import {
  type Json,
  boolOr,
  isObject,
  list,
  num,
  numOr,
  serverDate,
  str,
  strOr,
} from '../json';
import type {
  FinishedSoloPlayer,
  LiveSoloPlayer,
  PlayerSubscription,
  SoloRankSnapshot,
  WorldsSoloSnapshot,
  WorldsTodayRecord,
} from './types';

/** `intl` 없는 `Duration.inMinutes.clamp(0, …)` — 미래이거나 모르면 0(Dart `minutesSince`). */
function minutesSince(at: Date | null, now: Date): number {
  if (at === null) return 0;
  return Math.max(0, Math.floor((now.getTime() - at.getTime()) / 60_000));
}

export function toPlayerSubscription(j: Json): PlayerSubscription {
  return {
    playerId: numOr(j.playerId, 0),
    playerName: strOr(j.playerName, ''),
    playerImageUrl: strOr(j.playerImageUrl, ''),
    role: strOr(j.role, ''),
    teamId: numOr(j.teamId, 0),
    teamCode: strOr(j.teamCode, ''),
    teamName: strOr(j.teamName, ''),
    teamImageUrl: strOr(j.teamImageUrl, ''),
    subscribed: boolOr(j.subscribed, false),
    startEnabled: boolOr(j.startEnabled, true),
    endEnabled: boolOr(j.endEnabled, true),
  };
}

/** `GET /api/mobile/me/player-subscriptions` — 응답이 배열이다. */
export function toPlayerSubscriptions(json: unknown): PlayerSubscription[] {
  if (!Array.isArray(json)) throw new TypeError('player-subscriptions: 배열이 아니다');
  return list(json, toPlayerSubscription);
}

function live(j: Json, now: Date): LiveSoloPlayer {
  const startedAt = serverDate(j.startedAt);
  return {
    name: strOr(j.playerName, ''),
    teamCode: strOr(j.teamCode, ''),
    champion: strOr(j.championName, ''),
    elapsedSeconds:
      startedAt === null
        ? 0
        : Math.max(0, Math.floor((now.getTime() - startedAt.getTime()) / 1000)),
    playerImageUrl: str(j.playerImageUrl),
    championImageUrl: str(j.championImageUrl),
    startedAt,
    playerId: num(j.playerId),
    cheerTotal: numOr(j.cheerTotal, 0),
    cheerMine: numOr(j.cheerMine, 0),
    platform: str(j.platform),
    teamImageUrl: str(j.teamImageUrl),
  };
}

function finished(j: Json, now: Date): FinishedSoloPlayer {
  const seconds = num(j.durationSeconds);
  return {
    name: strOr(j.playerName, ''),
    teamCode: strOr(j.teamCode, ''),
    won: j.win === true,
    minutesAgo: minutesSince(serverDate(j.endedAt), now),
    durationMinutes: seconds === null ? null : Math.floor(seconds / 60),
    playerImageUrl: str(j.playerImageUrl),
    cheerTotal: numOr(j.cheerTotal, 0),
    playerId: num(j.playerId),
  };
}

/**
 * `live` + `finished` → 스냅샷. **승패(`win`)가 불리언이 아닌 종료 행은 버린다** —
 * 결과를 모르는 경기를 패배로 그리지 않는다(Dart `soloSnapshotFromJson` 과 같다).
 */
export function toSoloRankSnapshot(json: unknown, now: Date): SoloRankSnapshot {
  if (!isObject(json)) throw new TypeError('solo-rank: 객체가 아니다');
  return {
    live: list(json.live, (e) => live(e, now)),
    finished: list(json.finished, (e) => e).filter((e) => typeof e.win === 'boolean').map((e) => finished(e, now)),
  };
}

/** `GET /api/mobile/me/solo-rank/worlds`. */
export function toWorldsSoloSnapshot(json: unknown, now: Date): WorldsSoloSnapshot {
  if (!isObject(json)) throw new TypeError('solo-rank/worlds: 객체가 아니다');
  const today: Record<number, WorldsTodayRecord> = {};
  for (const e of list(json.today, (x) => x)) {
    const id = num(e.playerId);
    if (id === null) continue;
    today[id] = { games: numOr(e.games, 0), wins: numOr(e.wins, 0), losses: numOr(e.losses, 0) };
  }
  return {
    players: list(json.players, toPlayerSubscription),
    solo: toSoloRankSnapshot(json, now),
    today,
  };
}

/** 해외 지역 표기. KR·빈 값이면 null, 뒤의 숫자는 뗀다(`EUW1` → `EUW`). Dart `overseasRegion`. */
export function overseasRegion(platform: string | null): string | null {
  if (platform === null || platform === '' || platform.toUpperCase() === 'KR') return null;
  return platform.toUpperCase().replace(/\d+$/, '');
}
