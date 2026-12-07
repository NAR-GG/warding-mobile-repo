// 뮤테이션 테스트에서 살아남은 분기 — 필터 동기화·토글·날짜 키·점 찍기.
import assert from 'node:assert/strict';
import test from 'node:test';

import { toMemberNotification } from 'warding-api';

import { TYPE_LABEL_KEYS, type TypeKey, dayKey, markedDays, nextFilters, syncAll } from './feed';

/** KST 벽시계 시각 → 순간. 테스트가 실행 기기 시간대에 흔들리지 않게 한다(기본 오프셋이 KST). */
const kst = (y: number, m: number, d: number, h = 0, mi = 0) => new Date(Date.UTC(y, m - 1, d, h - 9, mi));

const noti = (id: number, at: Date) =>
  toMemberNotification({ id, type: 'SET_START', title: 't', body: 'b', data: {}, read: false, createdAt: at.toISOString() });

test('칩 라벨 키는 messages 의 키와 같다', () => {
  assert.deepEqual(TYPE_LABEL_KEYS, { ALL: 'typeAll', SET_START: 'typeSetStart', SET_END: 'typeSetEnd', LIVE_EVENT: 'typeLive' });
});

test('syncAll: 아무것도 없으면 ALL, 타입이 있으면 ALL 을 내리고, ALL 만 있으면 그대로', () => {
  assert.deepEqual([...syncAll(new Set<TypeKey>(), new Set())], ['ALL']);
  assert.deepEqual([...syncAll(new Set<TypeKey>(['SET_START']), new Set())], ['SET_START']);
  assert.deepEqual([...syncAll(new Set<TypeKey>(['ALL']), new Set())], ['ALL']);
  assert.deepEqual([...syncAll(new Set<TypeKey>(['ALL', 'SET_END']), new Set())], ['SET_END']);
  assert.deepEqual([...syncAll(new Set<TypeKey>(['ALL']), new Set(['페이커']))], []);
});

test('nextFilters: ALL 을 새로 골랐을 때만 비우고, 이미 ALL 이면 선수는 유지한다', () => {
  const players = new Set(['페이커']);
  const fresh = nextFilters(new Set<TypeKey>(['SET_START']), new Set<TypeKey>(['SET_START', 'ALL']), players);
  assert.deepEqual([...fresh.types], ['ALL']);
  assert.equal(fresh.players.size, 0);
  const keep = nextFilters(new Set<TypeKey>(['ALL']), new Set<TypeKey>(['ALL']), players);
  assert.deepEqual([...keep.types], []);
  assert.deepEqual([...keep.players], ['페이커']);
  const other = nextFilters(new Set<TypeKey>(['ALL']), new Set<TypeKey>(['SET_START']), new Set());
  assert.deepEqual([...other.types], ['SET_START']);
});

test('dayKey: 한 자리 월·일은 0 을 채운다', () => {
  assert.equal(dayKey(kst(2026, 1, 5, 12)), '2026-01-05');
  assert.equal(dayKey(kst(2026, 12, 31, 12)), '2026-12-31');
});

test('markedDays: 해당 연·월만 센다', () => {
  const src = [noti(1, kst(2026, 12, 7, 12)), noti(2, kst(2026, 11, 7, 12)), noti(3, kst(2025, 12, 9, 12))];
  const all = new Set<TypeKey>(['ALL']);
  assert.deepEqual([...markedDays(src, all, new Set(), 2026, 12)], [7]);
  assert.deepEqual([...markedDays(src, all, new Set(), 2025, 12)], [9]);
  assert.deepEqual([...markedDays(src, all, new Set(), 2026, 11)], [7]);
  assert.deepEqual([...markedDays(src, all, new Set(), 2024, 12)], []);
});
