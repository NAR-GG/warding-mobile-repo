/**
 * 내 선수의 **분류·필터 규칙** — 순수 함수만.
 *
 * Flutter `my_players_viewmodel.dart` 와 `solo_rank_rules.dart` 의 복제다. 코드를
 * 공유하지 않으므로 **한쪽을 고치면 반드시 다른 쪽도 본다.** 상태를 쥐는 쪽은
 * `ui/MyPlayersStage.tsx` 이고, 규칙을 테스트로 지키려고 여기로 분리했다.
 */
import type { FinishedSoloPlayer, LiveSoloPlayer, PlayerSubscription, SoloRankSnapshot } from 'warding-api';

import type { Tx } from '@/shared/i18n';

export type MyPlayerStatus = 'live' | 'played' | 'quiet';

/** 목록 한 줄 — 구독(명단) 선수와 오늘 솔랭 상태. */
export type MyPlayerEntry = {
  player: PlayerSubscription;
  status: MyPlayerStatus;
  live?: LiveSoloPlayer;
  finished?: FinishedSoloPlayer;
};

/** 소식 없음 묶음이 접혀 있을 때 보이는 선수 수(Dart `quietVisibleCap`). */
export const QUIET_VISIBLE_CAP = 5;

/** 분류 결과. 팀 코드는 **명단에서 처음 나온 순서**로 한 번씩이다. */
export type Classified = {
  live: MyPlayerEntry[];
  played: MyPlayerEntry[];
  quiet: MyPlayerEntry[];
  teamCodes: string[];
  /** 팀 코드 → 응답이 준 로고 URL(없으면 빈 문자열). */
  teamLogos: Record<string, string>;
};

/**
 * 구독(명단) 선수를 솔랭 상태로 가른다.
 *
 * - 매칭 키는 **이름**이다(솔랭 `name` == 구독 `playerName`, Dart `soloKey`).
 * - 진행 중이면 오늘 끝난 기록이 있어도 솔랭 중에만 둔다 — 같은 선수가 두 묶음에
 *   나오지 않게.
 * - 끝난 경기는 선수당 가장 최근(`minutesAgo` 최소) 1건이다. 같으면 먼저 온 쪽.
 * - 솔랭 중은 경과가 짧은(최근 시작) 선수 먼저, 오늘 경기함은 최근에 끝난 선수 먼저,
 *   소식 없음은 명단 순서 그대로.
 */
export function classify(
  players: readonly PlayerSubscription[],
  solo: SoloRankSnapshot | null,
): Classified {
  const liveByName = new Map<string, LiveSoloPlayer>();
  for (const p of solo?.live ?? []) liveByName.set(p.name, p);

  const finishedByName = new Map<string, FinishedSoloPlayer>();
  for (const p of solo?.finished ?? []) {
    if (liveByName.has(p.name)) continue;
    const prev = finishedByName.get(p.name);
    if (prev === undefined || p.minutesAgo < prev.minutesAgo) finishedByName.set(p.name, p);
  }

  const live: MyPlayerEntry[] = [];
  const played: MyPlayerEntry[] = [];
  const quiet: MyPlayerEntry[] = [];
  const teamCodes: string[] = [];
  // `Object.create(null)` — `__proto__` 같은 예약 키도 일반 키로 저장된다(`{}` 는 프로토타입 setter 가 먹는다).
  const teamLogos: Record<string, string> = Object.create(null) as Record<string, string>;

  for (const player of players) {
    if (player.teamCode !== '' && !(player.teamCode in teamLogos)) {
      teamCodes.push(player.teamCode);
      teamLogos[player.teamCode] = player.teamImageUrl;
    }
    const l = liveByName.get(player.playerName);
    if (l !== undefined) {
      live.push({ player, status: 'live', live: l });
      continue;
    }
    const f = finishedByName.get(player.playerName);
    if (f !== undefined) {
      played.push({ player, status: 'played', finished: f });
      continue;
    }
    quiet.push({ player, status: 'quiet' });
  }

  live.sort((a, b) => a.live!.elapsedSeconds - b.live!.elapsedSeconds);
  played.sort((a, b) => a.finished!.minutesAgo - b.finished!.minutesAgo);

  return { live, played, quiet, teamCodes, teamLogos };
}

export type Filter = {
  query: string;
  /** null 이면 전체. */
  teamCode: string | null;
};

/** 검색(이름 부분일치·대소문자 무시)·팀 필터. 아무것도 안 걸렸으면 같은 배열. */
export function filterEntries(list: readonly MyPlayerEntry[], f: Filter): readonly MyPlayerEntry[] {
  const q = f.query.trim().toLowerCase();
  if (q === '' && f.teamCode === null) return list;
  return list.filter(
    (e) =>
      (f.teamCode === null || e.player.teamCode === f.teamCode) &&
      (q === '' || e.player.playerName.toLowerCase().includes(q)),
  );
}

/** 소식 없음 묶음의 접기 상태. */
export function quietView(quiet: readonly MyPlayerEntry[], expanded: boolean) {
  const collapsible = quiet.length > QUIET_VISIBLE_CAP;
  const visible = expanded || !collapsible ? quiet : quiet.slice(0, QUIET_VISIBLE_CAP);
  const hidden = expanded ? 0 : Math.max(0, quiet.length - QUIET_VISIBLE_CAP);
  return { visible, hidden, collapsible };
}

// ── 시간 ──────────────────────────────────────────────────

/**
 * 진행 중인 판의 경과 초. 시작 시각을 알면 기기 시계로 다시 계산하되 **서버
 * 스냅샷보다 작아지지 않는다** — 기기 시계가 뒤처지면 시간이 거꾸로 가 보인다
 * (Dart `liveElapsedSeconds`). 선수 페이지의 `liveSeconds` 와 규칙이 다르다.
 */
export function liveElapsedSeconds(snapshot: number, startedAt: Date | null, now: Date): number {
  if (startedAt === null) return snapshot;
  const seconds = Math.trunc((now.getTime() - startedAt.getTime()) / 1000);
  return seconds > snapshot ? seconds : snapshot;
}

/** `m:ss`, 한 시간 넘으면 `h:mm:ss`(Dart `formatElapsed`). */
export function formatElapsed(total: number): string {
  // 음수·소수는 0 이상 정수로 접는다 — 안 그러면 "-1:-5"·"0:59.5" 같은 표기가 나온다.
  const seconds = Math.max(0, Math.floor(total));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** 끝난 판 "N분 전" / "N시간 전"(Dart 의 `homeMinutesAgo`·`homeHoursAgo`). */
export const formatMinutesAgo = (minutes: number, t: Tx): string =>
  minutes < 60
    ? t('minutesAgo', { minutes })
    : t('hoursAgo', { hours: Math.trunc(minutes / 60) });
