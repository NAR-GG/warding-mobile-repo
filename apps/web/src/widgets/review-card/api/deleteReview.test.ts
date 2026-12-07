import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness(['deleteMyRating']);

const load = () => import('./deleteReview');

beforeEach(() => resetHarness());

test('성공하면 true 이고 내 평점 목록과 선수 평점 상세를 다시 그린다', async () => {
  const { deleteReview } = await load();
  harness.impl.deleteMyRating = () => okOf(null);
  assert.equal(await deleteReview('11', 22), true);
  assert.deepEqual(harness.calls, [{ name: 'deleteMyRating', args: [{ gameId: '11', participantId: 22 }, { token: 'tok' }] }]);
  assert.deepEqual(harness.revalidated, ['/my-review', '/rating/11/22']);
});

test('실패하면 false 이고 다시 그리지 않는다', async () => {
  const { deleteReview } = await load();
  harness.impl.deleteMyRating = () => failOf('server', 500);
  assert.equal(await deleteReview('11', 22), false);
  assert.deepEqual(harness.revalidated, []);
});

test('비로그인이면 서버를 부르지 않고 false', async () => {
  const { deleteReview } = await load();
  resetHarness(null);
  assert.equal(await deleteReview('11', 22), false);
  assert.equal(harness.calls.length, 0);
  assert.deepEqual(harness.revalidated, []);
});
