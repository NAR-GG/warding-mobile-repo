// 마이구독 피드의 날짜 묶음·달력 점이 기기 오프셋을 따른다.
import assert from 'node:assert/strict';
import test from 'node:test';

import { toMemberNotification } from 'warding-api';

import { type TypeKey, dayKey, flatten, markedDays } from './feed';

const noti = (id: number, iso: string) =>
  toMemberNotification({ id, type: 'SET_START', title: 't', body: 'b', data: {}, read: false, createdAt: `${iso}Z` });
const ALL = new Set<TypeKey>(['ALL']);
const NONE = new Set<string>();

test('dayKey: 같은 순간이 오프셋마다 다른 날짜', () => {
  const d = new Date('2026-12-31T16:00:00Z');
  assert.equal(dayKey(d), '2027-01-01');
  assert.equal(dayKey(d, 540), '2027-01-01');
  assert.equal(dayKey(d, 0), '2026-12-31');
  assert.equal(dayKey(d, -480), '2026-12-31');
  assert.equal(dayKey(d, 840), '2027-01-01');
});

test('flatten: 날짜 헤더가 오프셋에 따라 갈린다', () => {
  const src = [noti(1, '2026-12-07T16:00:00'), noti(2, '2026-12-07T10:00:00')];
  const days = (o: number) => flatten(src, ALL, NONE, o).filter((i) => i.kind === 'header').map((i) => (i.kind === 'header' ? i.day : ''));
  assert.deepEqual(days(540), ['2026-12-08', '2026-12-07']); // KST: 01:00(8일) / 19:00(7일)
  assert.deepEqual(days(0), ['2026-12-07']);
  assert.deepEqual(days(-480), ['2026-12-07']);
});

test('markedDays: 연·월·일이 오프셋 기준(월말·연말 경계)', () => {
  const src = [noti(1, '2026-12-31T16:00:00'), noti(2, '2026-12-31T14:59:59')];
  assert.deepEqual([...markedDays(src, ALL, NONE, 2027, 1, 540)], [1]);
  assert.deepEqual([...markedDays(src, ALL, NONE, 2026, 12, 540)], [31]);
  assert.deepEqual([...markedDays(src, ALL, NONE, 2026, 12, 0)], [31]);
  assert.deepEqual([...markedDays(src, ALL, NONE, 2027, 1, 0)], []);
});
