// 뮤테이션 테스트에서 살아남은 경계값을 고정한다 — collapse.ts 는 건드리지 않는다.
import assert from 'node:assert/strict';
import test from 'node:test';

import { COLLAPSE_DELTA, HIDE_DELTA, collapseStep, visibleChips } from './collapse';

test('visibleChips: 0 이하 개수는 칩 0개(음수여도 음수 칩이 나오지 않는다)', () => {
  assert.deepEqual(visibleChips(0, 64), { chips: 0, dots: false });
  assert.deepEqual(visibleChips(-1, 64), { chips: 0, dots: false });
});

test('visibleChips: 독립 공식과 모든 높이·개수에서 일치한다', () => {
  // 칩 n개 = 15n + (n-1) = 16n-1, 날짜 숫자 18, dots 13.
  for (let row = 18; row <= 100; row++) {
    const avail = row - 18;
    const fitAll = Math.max(0, Math.floor((avail + 1) / 16));
    const fitDots = Math.max(0, Math.floor((avail - 13 + 1) / 16));
    for (let count = 1; count <= 8; count++) {
      const want = count <= fitAll ? { chips: count, dots: false } : { chips: fitDots, dots: true };
      assert.deepEqual(visibleChips(count, row), want, `row=${row} count=${count}`);
    }
  }
});

test('collapseStep: delta 0 은 상태를 그대로 돌려준다(누적도 유지)', () => {
  assert.deepEqual(collapseStep({ mode: 'month', acc: 5 }, 0, false), { mode: 'month', acc: 5 });
  assert.deepEqual(collapseStep({ mode: 'hidden', acc: -7 }, 0, false), { mode: 'hidden', acc: -7 });
});

test('collapseStep: 40 정확히에서 접고 39 는 누적만 한다', () => {
  assert.deepEqual(collapseStep({ mode: 'month', acc: 0 }, COLLAPSE_DELTA, false), { mode: 'week', acc: 0 });
  assert.deepEqual(collapseStep({ mode: 'month', acc: 0 }, COLLAPSE_DELTA - 1, false), { mode: 'month', acc: COLLAPSE_DELTA - 1 });
});

test('collapseStep: 주간 → 숨김은 누적 160 정확히부터', () => {
  assert.deepEqual(collapseStep({ mode: 'week', acc: 148 }, 12, false), { mode: 'hidden', acc: 0 });
  assert.deepEqual(collapseStep({ mode: 'week', acc: 148 }, 11, false), { mode: 'week', acc: 159 });
  assert.equal(HIDE_DELTA, 160);
});

test('collapseStep: 숨김에서 더 내려도 누적만 쌓이고 모드는 그대로(누적을 0 으로 지우지 않는다)', () => {
  assert.deepEqual(collapseStep({ mode: 'hidden', acc: 150 }, 20, false), { mode: 'hidden', acc: 170 });
});

test('collapseStep: 방향이 바뀌면 누적을 새로 센다(큰 누적에서도)', () => {
  assert.deepEqual(collapseStep({ mode: 'week', acc: 100 }, -5, false), { mode: 'week', acc: -5 });
  assert.deepEqual(collapseStep({ mode: 'week', acc: -100 }, 5, false), { mode: 'week', acc: 5 });
});

test('collapseStep: 올릴 때는 숨김에서만 -40 정확히 부터 주간으로, 다른 모드는 누적만', () => {
  assert.deepEqual(collapseStep({ mode: 'hidden', acc: 0 }, -COLLAPSE_DELTA, false), { mode: 'week', acc: 0 });
  assert.deepEqual(collapseStep({ mode: 'hidden', acc: 0 }, -5, false), { mode: 'hidden', acc: -5 });
  assert.deepEqual(collapseStep({ mode: 'week', acc: 0 }, -20, false), { mode: 'week', acc: -20 });
  assert.deepEqual(collapseStep({ mode: 'month', acc: 0 }, -20, false), { mode: 'month', acc: -20 });
});
