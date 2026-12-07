import { registerHooks } from 'node:module';
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

(globalThis as unknown as { React: unknown }).React = { createElement: () => null };

installServerHarness(['fetchMyRatings']);

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@/widgets/review-card') {
      return { url: 'data:text/javascript,export const ReviewCard = () => null;', shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const load = () => import('./loadMoreReviews');

beforeEach(() => resetHarness());

const kst = (y: number, m: number, d: number, h = 0) => new Date(Date.UTC(y, m - 1, d, h - 9));

const rating = (ratingId: number, createdAt: Date) => ({ ratingId, createdAt });

test('요청한 page 를 그대로 부르고, 다음 쪽이 남았는지는 page+1 < totalPages 다', async () => {
  const { loadMoreReviews } = await load();
  harness.impl.fetchMyRatings = (arg) => {
    const { page } = arg as { page: number };
    return okOf({ ratings: [rating(page + 1, kst(2026, 4, 20 - page))], page, size: 20, totalElements: 2, totalPages: 2 });
  };

  const first = await loadMoreReviews(0, null);
  assert.equal(first!.hasNext, true);

  const second = await loadMoreReviews(1, first!.lastDate);
  assert.equal(second!.hasNext, false);
  assert.deepEqual(harness.calls.map((c) => c.args[0]), [{ page: 0 }, { page: 1 }]);
  assert.deepEqual(harness.calls[0]!.args[1], { token: 'tok', cache: 'no-store' });
});

test('이어받은 마지막 항목의 날짜 키를 돌려준다', async () => {
  const { loadMoreReviews } = await load();
  harness.impl.fetchMyRatings = () =>
    okOf({ ratings: [rating(1, kst(2026, 4, 20, 10)), rating(2, kst(2026, 4, 19, 9))], page: 1, size: 20, totalElements: 2, totalPages: 2 });

  assert.equal((await loadMoreReviews(1, null))!.lastDate, '2026.04.19');
});

test('받은 항목이 없으면 이전 날짜 키를 유지한다', async () => {
  const { loadMoreReviews } = await load();
  harness.impl.fetchMyRatings = () => okOf({ ratings: [], page: 1, size: 20, totalElements: 0, totalPages: 1 });

  assert.equal((await loadMoreReviews(1, '2026.04.19'))!.lastDate, '2026.04.19');
});

test('실패하면 null 이다 — 이미 보던 목록을 에러로 덮지 않는다', async () => {
  const { loadMoreReviews } = await load();
  harness.impl.fetchMyRatings = () => failOf('server', 500);
  assert.equal(await loadMoreReviews(1, null), null);
});

test('비로그인이면 서버를 부르지 않고 null', async () => {
  const { loadMoreReviews } = await load();
  resetHarness(null);
  assert.equal(await loadMoreReviews(1, null), null);
  assert.equal(harness.calls.length, 0);
});
