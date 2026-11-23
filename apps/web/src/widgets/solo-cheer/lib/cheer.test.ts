import test from 'node:test';
import assert from 'node:assert/strict';

import { mergeCheer, nextCheerBatch } from './cheer';

test('응원은 한 번에 30개까지만 보낸다', () => {
  assert.equal(nextCheerBatch(0), 0);
  assert.equal(nextCheerBatch(7), 7);
  assert.equal(nextCheerBatch(30), 30);
  assert.equal(nextCheerBatch(31), 30);
  assert.equal(nextCheerBatch(-3), 0);
});

test('서버 합계는 로컬을 줄이지 못한다', () => {
  assert.deepEqual(mergeCheer({ total: 120, mine: 8 }, { total: 100, mine: 5 }), {
    total: 120,
    mine: 8,
  });
  assert.deepEqual(mergeCheer({ total: 10, mine: 1 }, { total: 100, mine: 5 }), {
    total: 100,
    mine: 5,
  });
});
