import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness(['deleteMyRating', 'saveMyRating']);

const load = () => import('./saveRating');
const T = { token: 'tok' };

beforeEach(() => resetHarness());

test('저장: 별점은 반올림한 정수로 보내고 두 경로를 다시 그린다', async () => {
  const a = await load();
  harness.impl.saveMyRating = () => okOf(null);
  assert.equal(await a.saveRating('11', 22, 3.5, '굿'), true);
  assert.deepEqual(harness.calls, [
    { name: 'saveMyRating', args: [{ gameId: '11', participantId: 22, rating: 4, comment: '굿' }, T] },
  ]);
  assert.deepEqual(harness.revalidated, ['/rating/11/22', '/my-review']);
});

test('저장: 반올림 경계(3.4→3, 0.5→1, 4.49→4, 5→5)', async () => {
  const a = await load();
  harness.impl.saveMyRating = () => okOf(null);
  for (const [input, want] of [[3.4, 3], [0.5, 1], [4.49, 4], [5, 5], [0, 0]]) {
    harness.calls.length = 0;
    await a.saveRating('1', 1, input as number, '');
    assert.equal((harness.calls[0]?.args[0] as { rating: number }).rating, want, String(input));
  }
});

test('저장: 실패면 false 이고 다시 그리지 않는다', async () => {
  const a = await load();
  harness.impl.saveMyRating = () => failOf('server', 500);
  assert.equal(await a.saveRating('1', 2, 3, 'c'), false);
  assert.deepEqual(harness.revalidated, []);
});

test('저장: 비로그인이면 서버를 부르지 않고 false', async () => {
  const a = await load();
  resetHarness(null);
  assert.equal(await a.saveRating('1', 2, 3, 'c'), false);
  assert.equal(harness.calls.length, 0);
});

test('삭제: 성공이면 두 경로를 다시 그린다', async () => {
  const a = await load();
  harness.impl.deleteMyRating = () => okOf(null);
  assert.equal(await a.deleteRating('11', 22), true);
  assert.deepEqual(harness.calls, [{ name: 'deleteMyRating', args: [{ gameId: '11', participantId: 22 }, T] }]);
  assert.deepEqual(harness.revalidated, ['/rating/11/22', '/my-review']);
});

test('삭제: 실패·비로그인은 false', async () => {
  const a = await load();
  harness.impl.deleteMyRating = () => failOf('network');
  assert.equal(await a.deleteRating('1', 2), false);
  assert.deepEqual(harness.revalidated, []);
  harness.calls.length = 0;
  resetHarness(null);
  assert.equal(await a.deleteRating('1', 2), false);
  assert.equal(harness.calls.length, 0);
});
