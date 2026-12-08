import test from 'node:test';
import assert from 'node:assert/strict';

import { CHEER_DEBOUNCE_MS, CHEER_MAX_WAIT_MS, MAX_CHEERS_PER_REQUEST, mergeCheer, nextCheerBatch } from './cheer';

function batches(pending: number): number[] {
  const out: number[] = [];
  let left = pending;
  while (left > 0) {
    const n = nextCheerBatch(left);
    out.push(n);
    left -= n;
  }
  return out;
}

test('Dart solo_cheer_controller_test — 30개를 넘으면 30씩 나눠 보낸다(65 → 30, 30, 5)', () => {
  assert.deepEqual(batches(65), [30, 30, 5]);
  assert.equal(MAX_CHEERS_PER_REQUEST, 30);
});

test('Dart solo_cheer_controller_test — 기본 debounce 는 1초, 최대 대기는 3초다', () => {
  assert.equal(CHEER_DEBOUNCE_MS, 1000);
  assert.equal(CHEER_MAX_WAIT_MS, 3000);
});

test('Dart solo_cheer_controller_test — 서버 폴링 값은 내 낙관적 수보다 작으면 무시하고, 크면 따라간다', () => {
  assert.deepEqual(mergeCheer({ total: 102, mine: 2 }, { total: 101, mine: 0 }), { total: 102, mine: 2 });
  assert.deepEqual(mergeCheer({ total: 102, mine: 2 }, { total: 150, mine: 2 }), { total: 150, mine: 2 });
});
