/**
 * 홈 화면의 **분류·표기 규칙** — 순수 함수만.
 *
 * Flutter `home_viewmodel.dart`·`home_standings_section.dart`·`home_content_section.dart`
 * 의 복제다. 코드를 공유하지 않으므로 **한쪽을 고치면 반드시 다른 쪽도 본다.**
 * 규칙을 테스트로 지키려고 컴포넌트와 분리했다.
 */
import type { FinishedSoloPlayer, LiveSoloPlayer, PlayerSubscription } from 'warding-api';

/** 솔랭 카드 상태 — Dart `SoloCardState`. 구독 조회가 끝나야 그리므로 loading 은 없다(SSR). */
export type SoloCardState = 'noSubscription' | 'noneActive' | 'active';

/**
 * 구독 0명이면 빈 카드, 진행 중·오늘 끝난 경기가 하나라도 있으면 active, 구독은
 * 있는데 둘 다 0이면 조용한 줄이다. (끝난 경기만 있어도 active — Dart 와 같다.)
 */
export function soloCardState(
  subscribedTotal: number,
  live: readonly LiveSoloPlayer[],
  finished: readonly FinishedSoloPlayer[],
): SoloCardState {
  if (subscribedTotal === 0) return 'noSubscription';
  return live.length > 0 || finished.length > 0 ? 'active' : 'noneActive';
}

/** 조용한 줄에 보이는 얼굴 수(Dart `SoloRankViewModel.quietFaceCount`). */
export const QUIET_FACE_COUNT = 5;

/**
 * 진행 중 카드의 경과 초 — Dart `_liveElapsedSeconds`. 시작 시각이 있으면 기기 시계로
 * 다시 계산하되 **서버 스냅샷보다 줄어들지 않는다**(기기 시계가 느린 경우 되감김 방지).
 */
export function liveElapsedSeconds(startedAt: Date | null, snapshot: number, now: Date): number {
  if (startedAt === null) return snapshot;
  const s = Math.floor((now.getTime() - startedAt.getTime()) / 1000);
  return s > snapshot ? s : snapshot;
}

/** `m:ss`, 한 시간 넘으면 `h:mm:ss`. */
export function formatElapsed(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** 구독 선수 중 구독한(`subscribed`) 사람만. 월즈 명단은 전부 오지만 구독 표시가 갈린다. */
export const subscribedOnly = (players: readonly PlayerSubscription[]): PlayerSubscription[] =>
  players.filter((p) => p.subscribed);

/** 홈 쇼츠 카드 수(Dart `HomeViewModel.shortsCardCount`). */
export const SHORTS_CARD_COUNT = 10;

/** 홈 커뮤니티 글 수(Dart `CommunitySummaryViewModel.postCount`). */
export const COMMUNITY_POST_COUNT = 4;

/** 홈 평점 한줄평 수(Dart `ReviewSummaryViewModel.count`). */
export const REVIEW_COUNT = 4;

/** 분 단위 경과를 "N분 전/N시간 전/N일 전" 으로 — Dart `homeMinutesAgo`·`homeHoursAgo`·`homeDaysAgo`. */
export function minutesAgoLabel(minutes: number): string {
  const m = Math.max(0, Math.floor(minutes));
  if (m < 60) return `${m}분 전`;
  if (m < 60 * 24) return `${Math.floor(m / 60)}시간 전`;
  return `${Math.floor(m / (60 * 24))}일 전`;
}

/**
 * 커뮤니티 글 시각 — Dart `_PostTile._ago`. **시간 단위로만** 자른다(1시간 미만은
 * "방금"). 목록(`timeAgo`)과 경계가 다르니 섞어 쓰지 않는다.
 */
export function postAgoLabel(createdAt: Date | null, now: Date): string {
  if (createdAt === null) return '';
  const h = Math.floor((now.getTime() - createdAt.getTime()) / 3_600_000);
  if (h < 1) return '방금';
  if (h < 24) return `${h}시간 전`;
  return `${Math.round(h / 24)}일 전`;
}

/** 오늘 경기 정렬 — 진행 중을 앞으로, 나머지는 서버 순서 그대로(안정 정렬). */
export function liveFirst<T extends { matchStatus: string }>(
  matches: readonly T[],
  isLive: (status: string) => boolean,
): T[] {
  return [...matches.filter((m) => isLive(m.matchStatus)), ...matches.filter((m) => !isLive(m.matchStatus))];
}

/** 순위표 칩 후보 — `ALL` 과 순위표 정보가 없는(`standings === null`) 리그는 뺀다. */
export function standingsChips<L extends { code: string; standings: boolean | null }>(
  leagues: readonly L[],
): L[] {
  return leagues.filter((l) => l.code !== 'ALL' && l.standings !== null);
}

/**
 * 순위표 기본 리그 — 서버 `defaultLeague` 가 고를 수 있으면 그것, 아니면 첫 번째.
 * 사용자가 URL 로 고른 리그가 고를 수 있으면 그게 우선이다.
 */
export function pickLeague(
  chips: readonly { code: string; standings: boolean | null }[],
  requested: string | undefined,
  serverDefault: string,
): string | null {
  const live = chips.filter((c) => c.standings === true).map((c) => c.code);
  if (requested !== undefined && live.includes(requested)) return requested;
  if (live.includes(serverDefault)) return serverDefault;
  return live[0] ?? null;
}

/** 표의 접힘 규칙: 첫 그룹만 보이고 나머지는 "더보기" 뒤. 접힌 팀 수를 센다. */
export function collapsedRest<G extends { rows: readonly unknown[] }>(
  groups: readonly G[],
): { rest: G[]; restCount: number } {
  const rest = groups.slice(1);
  return { rest, restCount: rest.reduce((n, g) => n + g.rows.length, 0) };
}

/** 그룹 이름 라벨 — Dart `standingsGroupLabel`(LEGEND/RISE). 모르면 null. */
export function groupLabel(name: string): string | null {
  switch (name.toUpperCase()) {
    case 'LEGEND':
      return '레전드 그룹';
    case 'RISE':
      return '라이즈 그룹';
    default:
      return null;
  }
}

/** 대진 뷰 — 한쪽만 있으면 있는 쪽, 둘 다 있으면 고른 쪽. */
export function effectiveBracketView(
  hasSwiss: boolean,
  hasKnockout: boolean,
  chosen: 'swiss' | 'knockout',
): 'swiss' | 'knockout' {
  if (!hasSwiss) return 'knockout';
  if (!hasKnockout) return 'swiss';
  return chosen;
}

/** 오늘 날짜 라벨 `M월 D일`(KST) — Dart `DateFormat.MMMd('ko')`. */
export function todayLabel(now: Date): string {
  const k = new Date(now.getTime() + 9 * 3_600_000);
  return `${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일`;
}

/** 닫은 공지 id 목록의 저장 키(Dart `dismissed_notice_ids`). */
export const DISMISSED_NOTICE_KEY = 'warding.home.dismissedNoticeIds';

/** 저장된 JSON 을 id 집합으로. 깨졌으면 빈 집합 — 배너를 한 번 더 보이는 쪽이 안전하다. */
export function parseDismissed(raw: string | null): Set<number> {
  if (raw === null) return new Set();
  try {
    const v: unknown = JSON.parse(raw);
    return new Set(Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
  } catch {
    return new Set();
  }
}
