/**
 * 내 선수·월즈 솔랭의 **분류·필터 규칙** — 순수 함수만.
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

/**
 * 월즈 출전 팀 → 소속 리그. **리그 칩 순서도 이 맵 순서를 따른다.**
 *
 * 서버 응답에 리그가 없고 DB 의 팀별 경기 리그는 국제전·컵이 섞여 못 쓴다(Dart
 * `worldsTeamLeague`, "월즈 한정 고정 맵"). 다른 대회로 넓히면 서버가 팀 리그를
 * 내려주게 바꾼다 — 그때 이 맵을 지운다.
 */
export const WORLDS_TEAM_LEAGUE: Readonly<Record<string, string>> = {
  T1: 'LCK',
  GEN: 'LCK',
  HLE: 'LCK',
  DK: 'LCK',
  KT: 'LCK',
  BLG: 'LPL',
  TES: 'LPL',
  AL: 'LPL',
  IG: 'LPL',
  JDG: 'LPL',
  WBG: 'LPL',
  G2: 'LEC',
  MKOI: 'LEC',
  FNC: 'LEC',
  KC: 'LEC',
  FLY: 'LCS',
  '100T': 'LCS',
  TL: 'LCS',
  TLAW: 'LCS',
  LYON: 'LCS',
  C9: 'LCS',
  CFO: 'LCP',
  PSG: 'LCP',
  TSW: 'LCP',
  GAM: 'LCP',
  VKS: 'CBLOL',
  LOUD: 'CBLOL',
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
  const teamLogos: Record<string, string> = {};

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
  /** null 이면 전체(월즈). */
  leagueCode: string | null;
  /** 월즈 "구독 선수" 탭. */
  subscribedOnly: boolean;
};

/** 검색(이름 부분일치·대소문자 무시)·팀·리그·구독 필터. 아무것도 안 걸렸으면 같은 배열. */
export function filterEntries(list: readonly MyPlayerEntry[], f: Filter): readonly MyPlayerEntry[] {
  const q = f.query.trim().toLowerCase();
  if (q === '' && f.teamCode === null && f.leagueCode === null && !f.subscribedOnly) return list;
  return list.filter(
    (e) =>
      (!f.subscribedOnly || e.player.subscribed) &&
      (f.leagueCode === null || WORLDS_TEAM_LEAGUE[e.player.teamCode] === f.leagueCode) &&
      (f.teamCode === null || e.player.teamCode === f.teamCode) &&
      (q === '' || e.player.playerName.toLowerCase().includes(q)),
  );
}

/** 팀 칩 — 리그를 골랐으면 그 리그 팀만(Dart `teamCodes`). */
export function visibleTeamCodes(teamCodes: readonly string[], leagueCode: string | null): string[] {
  if (leagueCode === null) return [...teamCodes];
  return teamCodes.filter((t) => WORLDS_TEAM_LEAGUE[t] === leagueCode);
}

/** 명단에 있는 리그 — `WORLDS_TEAM_LEAGUE` 순서. 맵에 없는 팀은 빠진다(Dart `leagueCodes`). */
export function leagueCodesOf(teamCodes: readonly string[]): string[] {
  const present = new Set(teamCodes.map((t) => WORLDS_TEAM_LEAGUE[t]));
  const all = [...new Set(Object.values(WORLDS_TEAM_LEAGUE))];
  return all.filter((l) => present.has(l));
}

/** 소식 없음 묶음의 접기 상태. */
export function quietView(quiet: readonly MyPlayerEntry[], expanded: boolean) {
  const collapsible = quiet.length > QUIET_VISIBLE_CAP;
  const visible = expanded || !collapsible ? quiet : quiet.slice(0, QUIET_VISIBLE_CAP);
  const hidden = expanded ? 0 : Math.max(0, quiet.length - QUIET_VISIBLE_CAP);
  return { visible, hidden, collapsible };
}

/** 구독 선수 한 명의 값만 바꾼 새 배열(낙관적 갱신·되돌리기용). */
export function patchPlayer(
  players: readonly PlayerSubscription[],
  playerId: number,
  patch: Partial<PlayerSubscription>,
): PlayerSubscription[] {
  return players.map((p) => (p.playerId === playerId ? { ...p, ...patch } : p));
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
export function formatElapsed(seconds: number): string {
  const h = Math.trunc(seconds / 3600);
  const m = Math.trunc((seconds % 3600) / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** 끝난 판 "N분 전" / "N시간 전"(Dart 의 `homeMinutesAgo`·`homeHoursAgo`). */
export const formatMinutesAgo = (minutes: number, t: Tx): string =>
  minutes < 60
    ? t('minutesAgo', { minutes })
    : t('hoursAgo', { hours: Math.trunc(minutes / 60) });
