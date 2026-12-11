import assert from 'node:assert/strict';
import test from 'node:test';

import { COLLAPSE_DELTA, collapseStep } from './collapse';

test('collapseStep: 월간에서 40px 내리면 주간이고, 39 는 누적만 한다', () => {
  assert.deepEqual(collapseStep({ mode: 'month', acc: 0 }, COLLAPSE_DELTA), { mode: 'week', acc: 0 });
  assert.deepEqual(collapseStep({ mode: 'month', acc: 0 }, COLLAPSE_DELTA - 1), { mode: 'month', acc: COLLAPSE_DELTA - 1 });
});

test('collapseStep: 나눠 내려도 같은 방향이면 합이 문턱을 넘을 때 접는다', () => {
  let s = collapseStep({ mode: 'month', acc: 0 }, 20);
  s = collapseStep(s, 20);
  assert.equal(s.mode, 'week');
});

test('collapseStep: 방향이 바뀌면 누적을 새로 세고, 올려도 펴지 않는다', () => {
  assert.deepEqual(collapseStep({ mode: 'month', acc: 30 }, -5), { mode: 'month', acc: -5 });
  assert.deepEqual(collapseStep({ mode: 'week', acc: 0 }, -500), { mode: 'week', acc: -500 });
});

test('collapseStep: delta 0 은 상태를 그대로 돌려준다', () => {
  assert.deepEqual(collapseStep({ mode: 'month', acc: 5 }, 0), { mode: 'month', acc: 5 });
});
