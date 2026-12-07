// 선수 페이지 시각 표기가 기기 오프셋을 따른다 — Intl 에 오프셋 시간대를 직접 줄 수 없어 UTC 로 옮겨 포맷한다.
import assert from 'node:assert/strict';
import test from 'node:test';

import { createTestTx } from '../../../shared/i18n/index.testing';

import { agoLabel, daysUntil, formatClock, formatMonthDay, formatMonthDayWeekday } from './format';

const t = new Date('2026-12-31T16:30:00Z'); // 목요일 UTC. KST 는 2027-01-01 금요일 01:30

test('formatClock: 오프셋 6종', () => {
  assert.equal(formatClock(t), '01:30');
  assert.equal(formatClock(t, 0), '16:30');
  assert.equal(formatClock(t, -480), '08:30');
  assert.equal(formatClock(t, 345), '22:15');
  assert.equal(formatClock(t, 840), '06:30');
  assert.equal(formatClock(t, -720), '04:30');
});

test('formatMonthDay(Weekday): 날짜·요일이 오프셋을 따른다(ko·en)', () => {
  assert.equal(formatMonthDay(t), '1월 1일');
  assert.equal(formatMonthDay(t, 'ko', 0), '12월 31일');
  assert.equal(formatMonthDay(t, 'en', 0), 'Dec 31');
  assert.equal(formatMonthDay(t, 'en', 540), 'Jan 1');
  assert.equal(formatMonthDayWeekday(t, 'ko', 540), '1월 1일 (금)');
  assert.equal(formatMonthDayWeekday(t, 'ko', 0), '12월 31일 (목)');
  assert.equal(formatMonthDayWeekday(t, 'en', 0), 'Thu, Dec 31');
  assert.equal(formatMonthDayWeekday(t, 'en', 540), 'Fri, Jan 1');
});

test('daysUntil: 달력 날짜 차이가 오프셋 기준', () => {
  const now = new Date('2026-12-31T10:00:00Z'); // KST 19:00(12-31)
  const match = new Date('2026-12-31T16:00:00Z'); // KST 01:00(01-01)
  assert.equal(daysUntil(match, now, 540), 1);
  assert.equal(daysUntil(match, now, 0), 0);
  assert.equal(daysUntil(match, now, -480), 0);
  assert.equal(daysUntil(new Date('2026-12-30T00:00:00Z'), now, 0), null);
});

test('agoLabel: 7일 넘은 날짜는 오프셋 기준 YYYY.MM.DD', () => {
  const tx = createTestTx('ko', 'player');
  const now = new Date('2027-01-20T00:00:00Z');
  assert.equal(agoLabel(t, now, tx, 540), '2027.01.01');
  assert.equal(agoLabel(t, now, tx, 0), '2026.12.31');
  assert.equal(agoLabel(t, now, tx), '2027.01.01');
});
