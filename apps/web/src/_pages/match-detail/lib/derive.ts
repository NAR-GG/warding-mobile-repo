import type { MatchChampionPick, MatchGame, MatchLiveEvent, MatchLiveEvents, ScheduleMatch } from 'warding-api';

/** 진입 기본 세트: 요청한 세트 → LIVE → 가장 큰 ENDED → 첫 세트 → 1 (Dart `_computeInitialSet`). */
export function initialSet(games: MatchGame[], requested: number | null): number {
  if (requested !== null && (games.length === 0 || games.some((g) => g.gameOrder === requested))) {
    return requested;
  }
  if (games.length === 0) return 1;
  const live = games.find((g) => g.status === 'LIVE');
  if (live) return live.gameOrder;
  const ended = games.filter((g) => g.status === 'ENDED').map((g) => g.gameOrder);
  return ended.length > 0 ? Math.max(...ended) : games[0]!.gameOrder;
}

export function reselectSet(games: MatchGame[], current: number): number {
  return games.length > 0 && !games.some((g) => g.gameOrder === current) ? initialSet(games, null) : current;
}

export function deepLinkSet(games: MatchGame[], current: number, requested: number | null): number {
  const base = reselectSet(games, current);
  return requested !== null && requested !== base && games.some((g) => g.gameOrder === requested) ? requested : base;
}

export function withoutSet<T>(cache: Record<number, T>, set: number): Record<number, T> {
  const { [set]: _dropped, ...rest } = cache;
  return rest;
}

export function synthesizeNexusEvent(
  data: MatchLiveEvents | null,
  games: MatchGame[],
  set: number,
  match: ScheduleMatch | null,
): MatchLiveEvent | null {
  if (data === null || match === null) return null;
  if (data.events.some((e) => e.type === 'nexus')) return null;
  const game = games.find((g) => g.gameOrder === set);
  if (game?.status !== 'ENDED') return null;
  const winnerCode = game.winnerTeamCode;
  if (winnerCode === null || winnerCode === '') return null;
  const winner = winnerCode === match.teamA.teamCode ? match.teamA : winnerCode === match.teamB.teamCode ? match.teamB : null;
  if (winner === null) return null;
  const teamSide =
    data.blueTeamName === winner.teamName
      ? 'Blue'
      : data.redTeamName === winner.teamName
        ? 'Red'
        : winnerCode === match.teamA.teamCode
          ? 'Blue'
          : 'Red';
  const latest = data.events[0];
  return {
    type: 'nexus',
    gameTime: latest?.gameTime ?? '',
    gameTimeSeconds: latest?.gameTimeSeconds ?? 0,
    killer: null,
    victim: null,
    teamKillCount: null,
    subType: null,
    teamSide,
    teamName: winner.teamName,
    count: null,
  };
}

export function withNexusEvent(
  data: MatchLiveEvents | null,
  games: MatchGame[],
  set: number,
  match: ScheduleMatch | null,
): MatchLiveEvents | null {
  const nexus = synthesizeNexusEvent(data, games, set, match);
  return data === null || nexus === null ? data : { ...data, events: [nexus, ...data.events] };
}

export function isSetLive(games: MatchGame[], set: number): boolean {
  return games.find((g) => g.gameOrder === set)?.status === 'LIVE';
}

/** 경기 종료 여부(Dart `_isCompletedStatus`). */
export function isCompletedStatus(status: string): boolean {
  const s = status.toLowerCase();
  return (
    s.includes('complet') || s.includes('end') || s.includes('done') || s.includes('finish') ||
    status.includes('종료') || status.includes('완료')
  );
}

/** `2026-09-13` → `26.09.13`. */
export function shortDate(date: string | null): string {
  const m = date === null ? null : /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  return m === null ? '' : `${m[1]!.slice(2)}.${m[2]}.${m[3]}`;
}

/** `결승 | GEN vs HLE` → `결승`. */
export function stageOf(title: string): string {
  const i = title.indexOf('|');
  return (i >= 0 ? title.slice(0, i) : title).trim();
}

/**
 * 이 세트의 실제 (블루, 레드). 일정의 A/B 는 경기 단위라 세트마다 바뀌는 진영을
 * 모른다 — `/champions` 의 블루 팀 코드(없으면 팀명)로 맞춘다(Dart `_sideTeams`).
 */
export function sideTeams(
  match: ScheduleMatch,
  pick: MatchChampionPick | null,
): { blue: ScheduleMatch['teamA']; red: ScheduleMatch['teamB'] } {
  if (pick === null) return { blue: match.teamA, red: match.teamB };
  const same = (a: string | null, b: string) =>
    a !== null && a !== '' && b !== '' && a.toLowerCase() === b.toLowerCase();
  const b = pick.blueTeam;
  const swapped =
    same(b.teamCode, match.teamB.teamCode) || (b.teamCode === null && same(b.teamName, match.teamB.teamName));
  return swapped ? { blue: match.teamB, red: match.teamA } : { blue: match.teamA, red: match.teamB };
}

/** 스코어 아래 라벨 문구. 로케일마다 다르므로 호출부가 번역해 넘긴다. */
export type SetLabelText = {
  inProgress: (set: number) => string;
  winner: (set: number, teamCode: string) => string;
};

const KO_SET_LABEL: SetLabelText = {
  inProgress: (n) => `SET ${n} 진행중`,
  winner: (n, w) => `SET ${n} ${w} 승`,
};

/** 스코어 아래 라벨: 진행 중이면 `SET n 진행중`, 끝난 세트는 `SET n XXX 승`. */
export function setLabel(
  match: ScheduleMatch,
  game: MatchGame | undefined,
  set: number,
  text: SetLabelText = KO_SET_LABEL,
): string | null {
  if (game?.status === 'LIVE') {
    const s = match.matchStatus;
    // 서버가 내려준 상태 문구는 그대로 쓴다(서버 데이터는 번역하지 않는다).
    return s.includes('진행') || s.toUpperCase().includes('SET') ? s : text.inProgress(set);
  }
  if (game?.status !== 'ENDED' || !game.winnerTeamCode) return null;
  const w = game.winnerTeamCode;
  return w === match.teamA.teamCode || w === match.teamB.teamCode ? text.winner(set, w) : null;
}

/** 드래곤 속성(한국어·영어) → 에셋. 모르면 기본 드래곤(Dart `dragonAssetFor`). */
export function dragonAsset(sub: string | null): string {
  const s = (sub ?? '').trim();
  const l = s.toLowerCase();
  const n = (f: string) => `/images/objectives/${f}-dragon.png`;
  if (s.includes('바람') || l.includes('cloud')) return n('cloud');
  if (s.includes('바다') || l.includes('ocean')) return n('ocean');
  if (s.includes('대지') || s.includes('산') || l.includes('mountain')) return n('mountain');
  if (s.includes('화염') || s.includes('불') || l.includes('infernal')) return n('infernal');
  if (s.includes('마법공학') || l.includes('hextech')) return n('hextech');
  if (s.includes('화학공학') || l.includes('chemtech')) return n('chemtech');
  if (s.includes('장로') || l.includes('elder')) return n('elder');
  return n('cloud');
}

/** `78.6k`, 1000 미만은 그대로. */
export const formatGold = (g: number): string => (g < 1000 ? String(g) : `${(g / 1000).toFixed(1)}k`);

/** 폴링 주기(Dart 5초). */
export const POLL_MS = 5000;
