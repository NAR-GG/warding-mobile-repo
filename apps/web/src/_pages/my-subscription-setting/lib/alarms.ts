import type {
  PlayerAlarmUpdate,
  PlayerSubscription,
  TeamAlarmUpdate,
  TeamSubscription,
} from 'warding-api';

// Dart `TeamAlarmViewModel`·`PlayerAlarmViewModel`(deferSave) 의 순수 로직.
// 알림 필드만 비교한다 — 이름·로고 같은 표시 필드가 바뀌어도 dirty 가 아니다.

export function teamAlarmOf(t: TeamSubscription): TeamAlarmUpdate {
  return {
    setStartEnabled: t.setStartEnabled,
    setEndEnabled: t.setEndEnabled,
    liveEventEnabled: t.liveEventEnabled,
    killEnabled: t.killEnabled,
    baronEnabled: t.baronEnabled,
    dragonEnabled: t.dragonEnabled,
    towerEnabled: t.towerEnabled,
    inhibitorEnabled: t.inhibitorEnabled,
  };
}

export function playerAlarmOf(p: PlayerSubscription): PlayerAlarmUpdate {
  return { startEnabled: p.startEnabled, endEnabled: p.endEnabled };
}

function sameFields(a: object, b: object): boolean {
  const x = a as Record<string, unknown>;
  const y = b as Record<string, unknown>;
  return Object.keys(x).every((k) => x[k] === y[k]);
}

/** 기준선(saved)에 없는 항목은 바뀐 것으로 보지 않는다 — Dart `orElse: () => team`. */
export function changedBy<T>(
  saved: readonly T[],
  current: readonly T[],
  idOf: (t: T) => number,
  alarmOf: (t: T) => object,
): { before: T; after: T }[] {
  const out: { before: T; after: T }[] = [];
  for (const after of current) {
    const before = saved.find((s) => idOf(s) === idOf(after));
    if (before && !sameFields(alarmOf(before), alarmOf(after))) out.push({ before, after });
  }
  return out;
}

/**
 * 서버에서 새로 받은 목록에 저장 전 편집을 얹는다 — Dart `load(keepUnsaved: true)`.
 * 서버 목록에 아직 있는 항목만 남기고(`pending[id] ?? fetched`), 순서는 서버 기준이다.
 */
export function mergeUnsaved<T>(
  fetched: readonly T[],
  pending: readonly T[],
  idOf: (t: T) => number,
): T[] {
  const byId = new Map(pending.map((p) => [idOf(p), p]));
  return fetched.map((f) => byId.get(idOf(f)) ?? f);
}

// ── 저장 전 편집을 구독 관리 화면 왕복 동안 들고 있는 임시 보관 ──────────

export const STASH_KEY = 'ss:my:pending';
export const STASH_TTL_MS = 30 * 60 * 1000;

export type Stash = { teams: TeamSubscription[]; players: PlayerSubscription[] };

export function encodeStash(s: Stash, now: number): string {
  return JSON.stringify({ at: now, teams: s.teams, players: s.players });
}

/** 형식이 틀리거나 오래됐으면 null — 잘못된 보관본이 화면을 깨지 않게 한다. */
export function decodeStash(raw: string | null, now: number): Stash | null {
  if (!raw) return null;
  try {
    const j: unknown = JSON.parse(raw);
    if (typeof j !== 'object' || j === null) return null;
    const o = j as Record<string, unknown>;
    if (typeof o.at !== 'number' || now - o.at > STASH_TTL_MS || now < o.at) return null;
    if (!Array.isArray(o.teams) || !Array.isArray(o.players)) return null;
    return { teams: o.teams as TeamSubscription[], players: o.players as PlayerSubscription[] };
  } catch {
    return null;
  }
}
