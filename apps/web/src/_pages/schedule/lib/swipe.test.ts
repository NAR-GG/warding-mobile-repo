import assert from 'node:assert/strict';
import test from 'node:test';

import { swipeCommit } from './swipe';

test('swipeCommit: 천천히 놓으면 폭 절반이 기준이다', () => {
  assert.equal(swipeCommit(-200, 0, 375), 1);
  assert.equal(swipeCommit(200, 0, 375), -1);
  assert.equal(swipeCommit(-150, 0, 375), 0);
  assert.equal(swipeCommit(0, 0, 375), 0);
});

test('swipeCommit: 끌던 방향으로 튕기면 조금만 끌어도 넘기고, 반대로 튕기면 돌아온다', () => {
  assert.equal(swipeCommit(-30, -500, 375), 1);
  assert.equal(swipeCommit(30, 500, 375), -1);
  assert.equal(swipeCommit(-250, 500, 375), 0);
});
