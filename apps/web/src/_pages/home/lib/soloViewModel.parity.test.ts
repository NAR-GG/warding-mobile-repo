import test from 'node:test';
import assert from 'node:assert/strict';

import { clampSwipeIndex, pinnedFirst, soloHiddenCount } from './rules';

const live = (name: string, elapsedSeconds: number) => ({ name, elapsedSeconds });
const byElapsed = (a: { elapsedSeconds: number }, b: { elapsedSeconds: number }) =>
  a.elapsedSeconds - b.elapsedSeconds;

test('핀 고정한 선수가 먼저, 그 안에서는 최근 시작 먼저', () => {
  const sorted = [live('A', 300), live('B', 60), live('C', 120)].sort(byElapsed);
  assert.deepEqual(
    pinnedFirst(sorted, new Set()).map((p) => p.name),
    ['B', 'C', 'A'],
  );
  assert.deepEqual(
    pinnedFirst(sorted, new Set(['A'])).map((p) => p.name),
    ['A', 'B', 'C'],
  );
});

test('핀이 여럿이면 핀끼리도 최근 시작 먼저', () => {
  const sorted = [live('A', 300), live('B', 60), live('C', 120)].sort(byElapsed);
  assert.deepEqual(
    pinnedFirst(sorted, new Set(['A', 'C'])).map((p) => p.name),
    ['C', 'A', 'B'],
  );
});

test('hiddenCount 는 어디에도 안 나온 구독 선수 수, 음수가 되지 않는다', () => {
  assert.equal(soloHiddenCount(3, 1, 1), 1);
  assert.equal(soloHiddenCount(2, 2, 1), 0);
});

test('진행 중 선수가 줄어 범위를 벗어나면 스와이프 위치를 처음으로 돌린다', () => {
  assert.equal(clampSwipeIndex(1, 1), 0);
  assert.equal(clampSwipeIndex(1, 2), 1);
  assert.equal(clampSwipeIndex(0, 0), 0);
});
