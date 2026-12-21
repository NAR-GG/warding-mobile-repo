import { type MemberNotification, isCommunityType } from 'warding-api';

import type { Tx } from 'warding-i18n';
import { DEFAULT_UTC_OFFSET_MINUTES, dateKeyAt } from '@/shared/lib';

/**
 * 마이구독 피드의 필터·묶음 계산 — 순수 함수만.
 *
 * Dart `SubscriptionScreen` 의 `_matchesFilter`·`_syncAll`·`_markedDaysOf` 와
 * `SubscriptionFeedLayout.rebuild` 를 옮겼다. 서버는 타입 필터를 단일 값으로만
 * 받아 멀티셀렉트를 못 표현하므로, 받아 둔 전체를 클라이언트에서 거른다.
 */

/** 한 번에 받는 건수 — Dart `SubscriptionFeedViewModel._pageSize` 와 같다. */
export const FEED_PAGE_SIZE = 50;

/** 이벤트 타입 칩 키. `ALL` 은 필터 없음이다. */
export type TypeKey = 'ALL' | 'SET_START' | 'SET_END' | 'LIVE_EVENT';

export const TYPE_KEYS: readonly TypeKey[] = ['ALL', 'SET_START', 'SET_END', 'LIVE_EVENT'];

/** 칩 라벨의 메시지 키(`subscriptionFeed.*`). */
export const TYPE_LABEL_KEYS: Record<TypeKey, string> = {
  ALL: 'typeAll',
  SET_START: 'typeSetStart',
  SET_END: 'typeSetEnd',
  LIVE_EVENT: 'typeLive',
};

const TYPE_OF: Record<Exclude<TypeKey, 'ALL'>, MemberNotification['type']> = {
  SET_START: 'setStart',
  SET_END: 'setEnd',
  LIVE_EVENT: 'liveEvent',
};

/**
 * 알림 한 건이 필터에 걸리는지. 아무것도 안 골랐으면('전체') 모두 통과하고,
 * 타입·선수는 OR 로 합친다. **커뮤니티 알림은 항상 뺀다** — 마이구독은
 * 구독한 선수·팀의 소식이고 커뮤니티는 알림함으로 간다.
 */
export function matchesFilter(
  n: MemberNotification,
  types: ReadonlySet<TypeKey>,
  players: ReadonlySet<string>,
): boolean {
  if (isCommunityType(n.type)) return false;
  const active = [...types].filter((t): t is Exclude<TypeKey, 'ALL'> => t !== 'ALL');
  if (active.length === 0 && players.size === 0) return true;
  if (active.some((t) => TYPE_OF[t] === n.type)) return true;
  return (
    players.size > 0 &&
    n.type === 'playerSoloRank' &&
    players.has(n.data.playerName ?? '')
  );
}

export type Category = 'ALL' | 'PLAYER' | 'MATCH';

export function inCategory(n: MemberNotification, category: Category): boolean {
  if (category === 'ALL') return true;
  return category === 'PLAYER' ? n.type === 'playerSoloRank' : n.type !== 'playerSoloRank';
}

/**
 * `ALL` 을 다른 필터와 맞춘다 — 타입·선수 중 하나라도 골랐으면 `ALL` 을
 * 내리고, 아무것도 없으면 올린다.
 */
export function syncAll(types: ReadonlySet<TypeKey>, players: ReadonlySet<string>): Set<TypeKey> {
  const hasFilter = [...types].some((t) => t !== 'ALL') || players.size > 0;
  if (!hasFilter) return new Set<TypeKey>(['ALL']);
  return new Set([...types].filter((t) => t !== 'ALL'));
}

/** 타입 칩 토글 결과. `ALL` 을 새로 고르면 타입·선수 필터를 모두 비운다. */
export function nextFilters(
  prev: ReadonlySet<TypeKey>,
  next: ReadonlySet<TypeKey>,
  players: ReadonlySet<string>,
): { types: Set<TypeKey>; players: Set<string> } {
  if (next.has('ALL') && !prev.has('ALL')) {
    return { types: new Set<TypeKey>(['ALL']), players: new Set() };
  }
  return { types: syncAll(next, players), players: new Set(players) };
}

/**
 * 칩 표시 순서 — 고정(ALL) → 선택된 나머지 → 미선택 나머지. 각 그룹 안은
 * 원래 순서를 지킨다(Dart `NarChipMultiSelect`).
 */
export function orderTypeKeys(selected: ReadonlySet<TypeKey>): TypeKey[] {
  const rest = TYPE_KEYS.filter((k) => k !== 'ALL');
  return ['ALL', ...rest.filter((k) => selected.has(k)), ...rest.filter((k) => !selected.has(k))];
}

/** `YYYY-MM-DD`(기기 시간대 — `offsetMinutes`, 기본 KST). 같은 날짜끼리 묶는 키다. */
export function dayKey(t: Date, offsetMinutes: number = DEFAULT_UTC_OFFSET_MINUTES): string {
  return dateKeyAt(t, offsetMinutes);
}

export type FeedItem =
  | { kind: 'header'; day: string }
  | { kind: 'notification'; notification: MemberNotification };

/**
 * 필터를 통과한 알림을 [날짜 헤더 + 카드] 1차원 목록으로 편다. 입력은
 * 최신순이라 같은 날짜가 연속으로 모여 있으므로, 날짜가 바뀌는 첫 항목 앞에만
 * 헤더를 끼운다.
 */
export function flatten(
  source: readonly MemberNotification[],
  types: ReadonlySet<TypeKey>,
  players: ReadonlySet<string>,
  offsetMinutes: number = DEFAULT_UTC_OFFSET_MINUTES,
): FeedItem[] {
  const out: FeedItem[] = [];
  let last: string | null = null;
  for (const n of source) {
    if (!matchesFilter(n, types, players)) continue;
    const day = dayKey(n.createdAt, offsetMinutes);
    if (day !== last) {
      out.push({ kind: 'header', day });
      last = day;
    }
    out.push({ kind: 'notification', notification: n });
  }
  return out;
}

/**
 * 주어진 달에서 점을 찍을 일자 — 필터를 통과한 **받아 둔** 알림 기준이라 더
 * 과거(아직 안 받은 페이지)는 점이 안 찍힌다(Dart 와 같은 한계).
 */
export function markedDays(
  source: readonly MemberNotification[],
  types: ReadonlySet<TypeKey>,
  players: ReadonlySet<string>,
  year: number,
  month: number,
  offsetMinutes: number = DEFAULT_UTC_OFFSET_MINUTES,
): Set<number> {
  const days = new Set<number>();
  for (const n of source) {
    if (!matchesFilter(n, types, players)) continue;
    const [y, m, d] = dayKey(n.createdAt, offsetMinutes).split('-').map(Number);
    if (y === year && m === month && d !== undefined) days.add(d);
  }
  return days;
}

/** `M월 D일`(en `M/D`) — 헤더·날짜 칩 문구. `t` 는 `subscriptionFeed` 네임스페이스다. */
export function monthDay(day: string, t: Tx): string {
  const [, m, d] = day.split('-');
  return t('monthDay', { month: Number(m), day: Number(d) });
}
