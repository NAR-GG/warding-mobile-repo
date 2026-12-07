import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness([
  'addPlayerSubscription',
  'addTeamSubscription',
  'fetchAvailablePlayers',
  'removePlayerSubscription',
  'removeTeamSubscription',
]);

const load = () => import('./actions');
const T = { token: 'tok' };

beforeEach(() => resetHarness());

test('선수 검색: 검색어를 다듬고 100자로 자르고 페이지 크기를 싣는다', async () => {
  const a = await load();
  const { PAGE_SIZE } = await import('../lib/pageSize');
  harness.impl.fetchAvailablePlayers = () => okOf({ players: [] });
  assert.deepEqual(await a.fetchPlayersPageAction(`  ${'a'.repeat(120)}  `, 2), { kind: 'ok', value: { players: [] } });
  assert.deepEqual(harness.calls, [
    {
      name: 'fetchAvailablePlayers',
      args: [{ page: 2, size: PAGE_SIZE, query: 'a'.repeat(100) }, { token: 'tok', cache: 'no-store' }],
    },
  ]);
});

test('선수 검색: 빈·공백 검색어는 query 키를 아예 싣지 않는다', async () => {
  const a = await load();
  harness.impl.fetchAvailablePlayers = () => okOf({});
  await a.fetchPlayersPageAction('   ', 0);
  assert.equal('query' in (harness.calls[0]?.args[0] as object), false);
  await a.fetchPlayersPageAction('', 0);
  assert.equal('query' in (harness.calls[1]?.args[0] as object), false);
});

test('선수 검색: 음수·소수 페이지는 failed', async () => {
  const a = await load();
  for (const p of [-1, 1.5, NaN]) assert.deepEqual(await a.fetchPlayersPageAction('x', p), { kind: 'failed' }, String(p));
  assert.equal(harness.calls.length, 0);
});

test('선수 검색: 0 페이지는 허용, 비로그인·401·실패', async () => {
  const a = await load();
  harness.impl.fetchAvailablePlayers = () => failOf('unauthorized', 401);
  assert.deepEqual(await a.fetchPlayersPageAction('x', 0), { kind: 'unauthorized' });
  harness.impl.fetchAvailablePlayers = () => failOf('server', 500);
  assert.deepEqual(await a.fetchPlayersPageAction('x', 0), { kind: 'failed' });
  harness.calls.length = 0;
  resetHarness(null);
  assert.deepEqual(await a.fetchPlayersPageAction('x', 0), { kind: 'unauthorized' });
  assert.equal(harness.calls.length, 0);
});

test('선수 구독 토글: subscribe 면 추가, 아니면 해제', async () => {
  const a = await load();
  harness.impl.addPlayerSubscription = () => okOf(null);
  harness.impl.removePlayerSubscription = () => okOf(null);
  assert.deepEqual(await a.setPlayerSubscribedAction(5, true), { kind: 'ok', value: null });
  assert.deepEqual(await a.setPlayerSubscribedAction(5, false), { kind: 'ok', value: null });
  assert.deepEqual(harness.calls, [
    { name: 'addPlayerSubscription', args: [5, T] },
    { name: 'removePlayerSubscription', args: [5, T] },
  ]);
});

test('팀 구독 토글: subscribe 면 추가, 아니면 해제', async () => {
  const a = await load();
  harness.impl.addTeamSubscription = () => okOf(null);
  harness.impl.removeTeamSubscription = () => okOf(null);
  assert.deepEqual(await a.setTeamSubscribedAction(6, true), { kind: 'ok', value: null });
  assert.deepEqual(await a.setTeamSubscribedAction(6, false), { kind: 'ok', value: null });
  assert.deepEqual(harness.calls, [
    { name: 'addTeamSubscription', args: [6, T] },
    { name: 'removeTeamSubscription', args: [6, T] },
  ]);
});

test('구독 토글: 양수 정수가 아닌 id 는 failed', async () => {
  const a = await load();
  for (const id of [0, -3, 2.5, NaN, '1' as unknown as number]) {
    assert.deepEqual(await a.setPlayerSubscribedAction(id, true), { kind: 'failed' }, String(id));
    assert.deepEqual(await a.setTeamSubscribedAction(id, false), { kind: 'failed' }, String(id));
  }
  assert.equal(harness.calls.length, 0);
});

test('구독 토글: 비로그인·401·실패', async () => {
  const a = await load();
  harness.impl.addPlayerSubscription = () => failOf('unauthorized', 401);
  harness.impl.removeTeamSubscription = () => failOf('server', 500);
  assert.deepEqual(await a.setPlayerSubscribedAction(1, true), { kind: 'unauthorized' });
  assert.deepEqual(await a.setTeamSubscribedAction(1, false), { kind: 'failed' });
  harness.calls.length = 0;
  resetHarness(null);
  assert.deepEqual(await a.setPlayerSubscribedAction(1, true), { kind: 'unauthorized' });
  assert.deepEqual(await a.setTeamSubscribedAction(1, true), { kind: 'unauthorized' });
  assert.equal(harness.calls.length, 0);
});
