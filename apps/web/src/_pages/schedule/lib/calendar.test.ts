import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isValidDate,
  monthGrid,
  pickDate,
  shiftMonth,
  toWeekStart,
  todayKst,
  weekRow,
  weekdayKeys,
  weekdayLabels,
} from './calendar';

test('접힌 캘린더: 기준 날짜가 든 주 7칸, 없으면 첫 주', () => {
  const grid = monthGrid('2026-11');
  assert.equal(weekRow(grid, '2026-11-18').length, 7);
  assert.ok(weekRow(grid, '2026-11-18').includes('2026-11-18'));
  assert.deepEqual(weekRow(grid, '2099-01-01'), grid.slice(0, 7));
  assert.equal(weekdayKeys('sunday')[0], 'weekSun');
  assert.equal(weekdayKeys('monday')[6], 'weekSun');
});

test('KST 오늘: UTC 15시 이후는 다음 날이다', () => {
  assert.equal(todayKst(new Date('2026-11-23T15:00:00Z')), '2026-11-24');
  assert.equal(todayKst(new Date('2026-11-23T14:59:00Z')), '2026-11-23');
});

test('달 이동은 연을 넘긴다', () => {
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.equal(shiftMonth('2026-11', 0), '2026-11');
});

test('격자: 항상 42칸, 인접 달 날짜로 채운다', () => {
  // 2026-11-01 은 일요일.
  const mon = monthGrid('2026-11'); // 월요일 시작(기본)
  assert.equal(mon.length, 42);
  assert.equal(mon[0], '2026-10-26');
  assert.equal(mon[6], '2026-11-01');
  assert.equal(mon[41], '2026-12-06');
  const sun = monthGrid('2026-11', 'sunday');
  assert.equal(sun.length, 42);
  assert.equal(sun[0], '2026-11-01');
  assert.equal(sun[41], '2026-12-12');
});

test('격자: 1일이 시작 요일이면 앞 채움이 없고, 연을 넘어도 맞다', () => {
  assert.equal(monthGrid('2026-06')[0], '2026-06-01'); // 월요일
  const g = monthGrid('2027-01'); // 금요일 시작
  assert.equal(g[0], '2026-12-28');
  assert.equal(g.length, 42);
});

test('주 시작 설정 해석: 모르는 값은 월요일', () => {
  assert.equal(toWeekStart('sunday'), 'sunday');
  assert.equal(toWeekStart('monday'), 'monday');
  assert.equal(toWeekStart(null), 'monday');
  assert.equal(toWeekStart('x'), 'monday');
  assert.deepEqual(weekdayLabels('sunday')[0], '일');
  assert.deepEqual(weekdayLabels('monday')[6], '일');
});

test('날짜 검증', () => {
  assert.equal(isValidDate('2026-02-30'), false);
  assert.equal(isValidDate('2026-11-01'), true);
  assert.equal(isValidDate(undefined), false);
});

test('선택 날짜 결정', () => {
  const base = { today: '2026-11-24', matchDates: ['2026-10-09', '2026-10-03'] };
  assert.equal(pickDate({ ...base, date: '2026-10-05', month: '2026-10' }), '2026-10-05');
  assert.equal(pickDate({ ...base, date: 'x', month: '2026-11' }), '2026-11-24');
  assert.equal(pickDate({ ...base, date: undefined, month: '2026-10' }), '2026-10-03');
  assert.equal(pickDate({ ...base, date: undefined, month: '2026-09', matchDates: [] }), '2026-09-01');
  // 다른 달의 date 는 무시한다.
  assert.equal(pickDate({ ...base, date: '2026-09-01', month: '2026-10' }), '2026-10-03');
});
