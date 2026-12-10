import assert from 'node:assert/strict';
import test from 'node:test';

import { MONTH_ROW_HEIGHT, WEEK_ROW_HEIGHT, collapseStep, visibleChips } from './collapse';

test('visibleChips: 월간(56)은 두 경기까지 그대로, 셋부터는 한 칩 + dots', () => {
  assert.deepEqual(visibleChips(0, MONTH_ROW_HEIGHT), { chips: 0, dots: false });
  assert.deepEqual(visibleChips(1, MONTH_ROW_HEIGHT), { chips: 1, dots: false });
  assert.deepEqual(visibleChips(2, MONTH_ROW_HEIGHT), { chips: 2, dots: false });
  assert.deepEqual(visibleChips(3, MONTH_ROW_HEIGHT), { chips: 1, dots: true });
});

test('visibleChips: 주간(64)은 두 경기까지 그대로, 셋부터는 두 칩 + dots', () => {
  assert.deepEqual(visibleChips(2, WEEK_ROW_HEIGHT), { chips: 2, dots: false });
  assert.deepEqual(visibleChips(4, WEEK_ROW_HEIGHT), { chips: 2, dots: true });
});

test('collapseStep: 40px 내리면 주간, 거기서 160px 더 내려야 숨김', () => {
  let s = collapseStep({ mode: 'month', acc: 0 }, 39, false);
  assert.equal(s.mode, 'month');
  s = collapseStep(s, 1, false);
  assert.deepEqual(s, { mode: 'week', acc: 0 });
  s = collapseStep(s, 159, false);
  assert.equal(s.mode, 'week');
  s = collapseStep(s, 1, false);
  assert.deepEqual(s, { mode: 'hidden', acc: 0 });
});

test('collapseStep: 한 번에 월간에서 숨김까지 가지 않는다', () => {
  assert.equal(collapseStep({ mode: 'month', acc: 0 }, 500, false).mode, 'week');
});

test('collapseStep: 올리면 숨김에서만 주간으로 돌아오고 월간으로는 안 펴진다', () => {
  assert.deepEqual(collapseStep({ mode: 'hidden', acc: 0 }, -40, false), { mode: 'week', acc: 0 });
  assert.equal(collapseStep({ mode: 'week', acc: 0 }, -50, false).mode, 'week');
});

test('collapseStep: 맨 위에서는 항상 월간', () => {
  assert.deepEqual(collapseStep({ mode: 'hidden', acc: 99 }, 5, true), { mode: 'month', acc: 0 });
});

test('collapseStep: 방향이 바뀌면 누적을 새로 센다', () => {
  assert.equal(collapseStep({ mode: 'month', acc: 8 }, -5, false).acc, -5);
});
