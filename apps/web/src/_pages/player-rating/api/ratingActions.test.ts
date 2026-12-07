import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness(['fetchGameRatings', 'fetchPlayerRatingDetail']);

const load = () => import('./ratingActions');

beforeEach(() => resetHarness());

test('한줄평 더 보기: 로그인이면 토큰을 싣고 hasMore 를 계산한다', async () => {
  const a = await load();
  harness.impl.fetchPlayerRatingDetail = () => okOf({ reviews: ['r'], page: 1, totalPages: 3 });
  assert.deepEqual(await a.loadMoreReviewsAction('7', 4, 2), { reviews: ['r'], hasMore: true });
  assert.deepEqual(harness.calls, [
    { name: 'fetchPlayerRatingDetail', args: [{ gameId: '7', participantId: 4, page: 2 }, { token: 'tok', cache: 'no-store' }] },
  ]);
});

test('한줄평 더 보기: 마지막 페이지면 hasMore false (page+1 == totalPages)', async () => {
  const a = await load();
  harness.impl.fetchPlayerRatingDetail = () => okOf({ reviews: [], page: 2, totalPages: 3 });
  assert.equal((await a.loadMoreReviewsAction('7', 4, 3))?.hasMore, false);
  harness.impl.fetchPlayerRatingDetail = () => okOf({ reviews: [], page: 1, totalPages: 3 });
  assert.equal((await a.loadMoreReviewsAction('7', 4, 2))?.hasMore, true);
});

test('한줄평 더 보기: 비로그인은 토큰 없이, 실패는 null', async () => {
  const a = await load();
  resetHarness(null);
  harness.impl.fetchPlayerRatingDetail = () => failOf('server', 500);
  assert.equal(await a.loadMoreReviewsAction('7', 4, 1), null);
  assert.deepEqual(harness.calls[0]?.args[1], { cache: 'no-store' });
});

test('한줄평 더 보기: 잘못된 입력은 호출하지 않고 null', async () => {
  const a = await load();
  assert.equal(await a.loadMoreReviewsAction('x', 4, 1), null);
  assert.equal(await a.loadMoreReviewsAction('7', 4.5, 1), null);
  assert.equal(await a.loadMoreReviewsAction('7', 4, 0), null);
  assert.equal(await a.loadMoreReviewsAction('7', 4, 1.5), null);
  assert.equal(await a.loadMoreReviewsAction('7', 4, -1), null);
  assert.equal(harness.calls.length, 0);
});

test('세트 전환: 같은 playerId 의 participantId 를 찾는다', async () => {
  const a = await load();
  harness.impl.fetchGameRatings = () =>
    okOf({ players: [{ playerId: 1, participantId: 10 }, { playerId: 2, participantId: 20 }] });
  assert.deepEqual(await a.selectSetAction('5', 2), { kind: 'ok', participantId: 20 });
  assert.deepEqual(harness.calls, [{ name: 'fetchGameRatings', args: ['5', { token: 'tok', cache: 'no-store' }] }]);
});

test('세트 전환: 기록이 없으면 noRecord, 요청 실패면 failed', async () => {
  const a = await load();
  harness.impl.fetchGameRatings = () => okOf({ players: [{ playerId: 1, participantId: 10 }] });
  assert.deepEqual(await a.selectSetAction('5', 9), { kind: 'noRecord' });
  harness.impl.fetchGameRatings = () => failOf('server', 500);
  assert.deepEqual(await a.selectSetAction('5', 1), { kind: 'failed' });
});

test('세트 전환: 비로그인은 토큰 없이 받고, 잘못된 입력은 failed', async () => {
  const a = await load();
  resetHarness(null);
  harness.impl.fetchGameRatings = () => okOf({ players: [] });
  await a.selectSetAction('5', 1);
  assert.deepEqual(harness.calls[0]?.args[1], { cache: 'no-store' });
  harness.calls.length = 0;
  assert.deepEqual(await a.selectSetAction('x', 1), { kind: 'failed' });
  assert.deepEqual(await a.selectSetAction('5', 1.5), { kind: 'failed' });
  assert.equal(harness.calls.length, 0);
});
