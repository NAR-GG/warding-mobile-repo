import assert from 'node:assert/strict';
import test from 'node:test';

import { formatMonthDay, kstDay } from './rules';

test('kstDay + formatMonthDay: 홈 "오늘" 부제가 오프셋을 따른다', () => {
  const now = new Date('2026-12-31T16:00:00Z');
  assert.equal(formatMonthDay(kstDay(now), 'ko'), '1월 1일'); // 기본 KST
  assert.equal(formatMonthDay(kstDay(now, 0), 'ko'), '12월 31일');
  assert.equal(formatMonthDay(kstDay(now, -480), 'en'), 'Dec 31');
  assert.equal(formatMonthDay(kstDay(now, 840), 'en'), 'Jan 1');
});
