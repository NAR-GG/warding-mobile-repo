import test from 'node:test';
import assert from 'node:assert/strict';

import { toMemberNotification } from 'warding-api';

import { createTestTx } from '../../../shared/i18n/index.testing';

import {
  type TypeKey,
  flatten,
  markedDays,
  matchesFilter,
  monthDay,
  nextFilters,
  orderTypeKeys,
  syncAll,
} from './feed';

let seq = 0;
function noti(type: string, at: Date, data: Record<string, string> = {}) {
  seq += 1;
  return toMemberNotification({
    id: seq,
    type,
    title: 't',
    body: 'b',
    data,
    read: false,
    createdAt: at.toISOString(),
  });
}

const ALL = new Set<TypeKey>(['ALL']);
const NONE = new Set<string>();

test('커뮤니티 알림은 필터가 없어도 뺀다', () => {
  assert.equal(matchesFilter(noti('COMMUNITY_LIKE', new Date()), ALL, NONE), false);
});

test('필터가 없으면 경기·솔랭 알림은 모두 통과한다', () => {
  assert.equal(matchesFilter(noti('SET_START', new Date()), ALL, NONE), true);
  assert.equal(matchesFilter(noti('PLAYER_SOLO_RANK_STARTED', new Date()), ALL, NONE), true);
});

test('타입과 선수는 OR 로 합친다', () => {
  const start = noti('SET_START', new Date());
  const end = noti('SET_END', new Date());
  const solo = noti('PLAYER_SOLO_RANK_STARTED', new Date(), { playerName: '페이커' });
  const other = noti('PLAYER_SOLO_RANK_STARTED', new Date(), { playerName: '쵸비' });
  const types = new Set<TypeKey>(['SET_START']);
  const players = new Set(['페이커']);
  assert.equal(matchesFilter(start, types, players), true);
  assert.equal(matchesFilter(end, types, players), false);
  assert.equal(matchesFilter(solo, types, players), true);
  assert.equal(matchesFilter(other, types, players), false);
});

test('선수 필터는 솔랭 알림에만 걸린다', () => {
  const start = noti('SET_START', new Date(), { playerName: '페이커' });
  assert.equal(matchesFilter(start, new Set<TypeKey>(), new Set(['페이커'])), false);
});

test('syncAll — 필터가 생기면 ALL 을 내리고 없으면 올린다', () => {
  assert.deepEqual([...syncAll(new Set<TypeKey>(['ALL', 'SET_END']), NONE)], ['SET_END']);
  assert.deepEqual([...syncAll(new Set<TypeKey>(), NONE)], ['ALL']);
  assert.deepEqual([...syncAll(ALL, new Set(['페이커']))], []);
});

test('ALL 을 새로 고르면 타입·선수 필터를 모두 비운다', () => {
  const r = nextFilters(
    new Set<TypeKey>(['SET_END']),
    new Set<TypeKey>(['SET_END', 'ALL']),
    new Set(['페이커']),
  );
  assert.deepEqual([...r.types], ['ALL']);
  assert.equal(r.players.size, 0);
});

test('칩 순서 — 선택된 것이 ALL 바로 뒤로 온다', () => {
  assert.deepEqual(orderTypeKeys(new Set<TypeKey>(['LIVE_EVENT'])), [
    'ALL',
    'LIVE_EVENT',
    'SET_START',
    'SET_END',
  ]);
});

test('flatten — 날짜가 바뀌는 곳에만 헤더를 끼운다', () => {
  const a = noti('SET_START', new Date(2026, 10, 23, 20, 0));
  const b = noti('SET_END', new Date(2026, 10, 23, 18, 0));
  const c = noti('SET_START', new Date(2026, 10, 22, 21, 0));
  const hidden = noti('COMMUNITY_COMMENT', new Date(2026, 10, 22, 20, 0));
  const items = flatten([a, b, c, hidden], ALL, NONE);
  assert.deepEqual(
    items.map((i) => (i.kind === 'header' ? i.day : i.notification.id)),
    ['2026-11-23', a.id, b.id, '2026-11-22', c.id],
  );
});

test('markedDays — 그 달·필터 통과분만 센다', () => {
  const a = noti('SET_START', new Date(2026, 10, 23, 20, 0));
  const b = noti('SET_END', new Date(2026, 10, 5, 20, 0));
  const c = noti('SET_START', new Date(2026, 9, 5, 20, 0));
  assert.deepEqual([...markedDays([a, b, c], ALL, NONE, 2026, 11)].sort((x, y) => x - y), [5, 23]);
  assert.deepEqual([...markedDays([a, b, c], new Set<TypeKey>(['SET_START']), NONE, 2026, 11)], [23]);
});

test('monthDay', () => {
  const tx = (locale: 'ko' | 'en') => createTestTx(locale, 'subscriptionFeed');
  assert.equal(monthDay('2026-11-03', tx('ko')), '11월 3일');
  assert.equal(monthDay('2026-11-03', tx('en')), '11/3');
});
