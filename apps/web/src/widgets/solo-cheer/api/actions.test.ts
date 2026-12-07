import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness(['sendPlayerCheer']);

const load = () => import('./actions');

beforeEach(() => resetHarness());

test('성공하면 누적 합계와 내 횟수를 돌려준다', async () => {
  const { sendCheerAction } = await load();
  harness.impl.sendPlayerCheer = () => okOf({ total: 120, mine: 7 });
  assert.deepEqual(await sendCheerAction(5, 3), { kind: 'ok', total: 120, mine: 7 });
  assert.deepEqual(harness.calls, [{ name: 'sendPlayerCheer', args: [5, 3, { token: 'tok' }] }]);
});

test('한 번에 1~30 만 허용한다(경계 포함)', async () => {
  const { sendCheerAction } = await load();
  harness.impl.sendPlayerCheer = () => okOf({ total: 1, mine: 1 });
  assert.equal((await sendCheerAction(5, 1)).kind, 'ok');
  assert.equal((await sendCheerAction(5, 30)).kind, 'ok');
  harness.calls.length = 0;
  for (const c of [0, 31, -1, 1.5, NaN, Infinity]) {
    assert.deepEqual(await sendCheerAction(5, c), { kind: 'failed' }, String(c));
  }
  assert.equal(harness.calls.length, 0);
});

test('선수 id 는 양의 안전한 정수만', async () => {
  const { sendCheerAction } = await load();
  for (const id of [0, -1, 1.5, NaN, Number.MAX_SAFE_INTEGER + 1, '5' as unknown as number]) {
    assert.deepEqual(await sendCheerAction(id, 1), { kind: 'failed' }, String(id));
  }
  assert.equal(harness.calls.length, 0);
});

test('비로그인이면 unauthorized, 서버 401 도 unauthorized', async () => {
  const { sendCheerAction } = await load();
  resetHarness(null);
  assert.deepEqual(await sendCheerAction(5, 1), { kind: 'unauthorized' });
  assert.equal(harness.calls.length, 0);
  resetHarness();
  harness.impl.sendPlayerCheer = () => failOf('unauthorized', 401);
  assert.deepEqual(await sendCheerAction(5, 1), { kind: 'unauthorized' });
});

test('409·400 은 rejected, 그 외는 failed', async () => {
  const { sendCheerAction } = await load();
  harness.impl.sendPlayerCheer = () => failOf('server', 409);
  assert.deepEqual(await sendCheerAction(5, 1), { kind: 'rejected' });
  harness.impl.sendPlayerCheer = () => failOf('server', 400);
  assert.deepEqual(await sendCheerAction(5, 1), { kind: 'rejected' });
  harness.impl.sendPlayerCheer = () => failOf('server', 500);
  assert.deepEqual(await sendCheerAction(5, 1), { kind: 'failed' });
  harness.impl.sendPlayerCheer = () => failOf('network');
  assert.deepEqual(await sendCheerAction(5, 1), { kind: 'failed' });
  harness.impl.sendPlayerCheer = () => failOf('server', 404);
  assert.deepEqual(await sendCheerAction(5, 1), { kind: 'failed' });
});
