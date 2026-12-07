import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness([
  'fetchMyPlayerSubscriptions',
  'fetchMyTeamSubscriptions',
  'setPlayerSubscriptionAlarm',
  'setTeamSubscriptionAlarm',
]);

const load = () => import('./actions');
const NS = { token: 'tok', cache: 'no-store' };

beforeEach(() => resetHarness());

test('구독 목록: 구독 중인 팀만 남기고 선수는 그대로, 둘 다 토큰·no-store', async () => {
  const a = await load();
  harness.impl.fetchMyTeamSubscriptions = () =>
    okOf([
      { id: 1, subscribed: true },
      { id: 2, subscribed: false },
      { id: 3, subscribed: true },
    ]);
  harness.impl.fetchMyPlayerSubscriptions = () => okOf([{ id: 9 }, { id: 8 }]);
  assert.deepEqual(await a.loadMySubscriptionsAction(), {
    kind: 'ok',
    value: { teams: [{ id: 1, subscribed: true }, { id: 3, subscribed: true }], players: [{ id: 9 }, { id: 8 }] },
  });
  assert.deepEqual(harness.calls, [
    { name: 'fetchMyTeamSubscriptions', args: [NS] },
    { name: 'fetchMyPlayerSubscriptions', args: [NS] },
  ]);
});

test('구독 목록: 비로그인이면 unauthorized', async () => {
  const a = await load();
  resetHarness(null);
  assert.deepEqual(await a.loadMySubscriptionsAction(), { kind: 'unauthorized' });
  assert.equal(harness.calls.length, 0);
});

test('구독 목록: 어느 한쪽이 401 이면 unauthorized, 그 외 실패는 failed', async () => {
  const a = await load();
  harness.impl.fetchMyTeamSubscriptions = () => okOf([]);
  harness.impl.fetchMyPlayerSubscriptions = () => failOf('unauthorized', 401);
  assert.deepEqual(await a.loadMySubscriptionsAction(), { kind: 'unauthorized' });
  harness.impl.fetchMyTeamSubscriptions = () => failOf('unauthorized', 401);
  harness.impl.fetchMyPlayerSubscriptions = () => okOf([]);
  assert.deepEqual(await a.loadMySubscriptionsAction(), { kind: 'unauthorized' });
  harness.impl.fetchMyTeamSubscriptions = () => failOf('server', 500);
  assert.deepEqual(await a.loadMySubscriptionsAction(), { kind: 'failed' });
  harness.impl.fetchMyTeamSubscriptions = () => okOf([]);
  harness.impl.fetchMyPlayerSubscriptions = () => failOf('network');
  assert.deepEqual(await a.loadMySubscriptionsAction(), { kind: 'failed' });
});

test('팀 알림 저장: 올바른 id 면 본문과 토큰을 싣는다', async () => {
  const a = await load();
  harness.impl.setTeamSubscriptionAlarm = () => okOf(null);
  assert.deepEqual(await a.saveTeamAlarmAction(3, { x: 1 } as never), { kind: 'ok', value: null });
  assert.deepEqual(harness.calls, [{ name: 'setTeamSubscriptionAlarm', args: [3, { x: 1 }, { token: 'tok' }] }]);
});

test('선수 알림 저장: 올바른 id 면 본문과 토큰을 싣는다', async () => {
  const a = await load();
  harness.impl.setPlayerSubscriptionAlarm = () => okOf(null);
  assert.deepEqual(await a.savePlayerAlarmAction(4, { y: 2 } as never), { kind: 'ok', value: null });
  assert.deepEqual(harness.calls, [{ name: 'setPlayerSubscriptionAlarm', args: [4, { y: 2 }, { token: 'tok' }] }]);
});

test('알림 저장: 양수 정수가 아닌 id 는 failed 이고 서버를 부르지 않는다', async () => {
  const a = await load();
  for (const id of [0, -1, 1.5, NaN, Infinity, '3' as unknown as number, null as unknown as number]) {
    assert.deepEqual(await a.saveTeamAlarmAction(id, {} as never), { kind: 'failed' }, String(id));
    assert.deepEqual(await a.savePlayerAlarmAction(id, {} as never), { kind: 'failed' }, String(id));
  }
  assert.equal(harness.calls.length, 0);
});

test('알림 저장: 비로그인·401·실패', async () => {
  const a = await load();
  harness.impl.setTeamSubscriptionAlarm = () => failOf('unauthorized', 401);
  harness.impl.setPlayerSubscriptionAlarm = () => failOf('unauthorized', 401);
  assert.deepEqual(await a.saveTeamAlarmAction(1, {} as never), { kind: 'unauthorized' });
  assert.deepEqual(await a.savePlayerAlarmAction(1, {} as never), { kind: 'unauthorized' });
  harness.impl.setTeamSubscriptionAlarm = () => failOf('server', 500);
  harness.impl.setPlayerSubscriptionAlarm = () => failOf('network');
  assert.deepEqual(await a.saveTeamAlarmAction(1, {} as never), { kind: 'failed' });
  assert.deepEqual(await a.savePlayerAlarmAction(1, {} as never), { kind: 'failed' });
  harness.calls.length = 0;
  resetHarness(null);
  assert.deepEqual(await a.saveTeamAlarmAction(1, {} as never), { kind: 'unauthorized' });
  assert.deepEqual(await a.savePlayerAlarmAction(1, {} as never), { kind: 'unauthorized' });
  assert.equal(harness.calls.length, 0);
});
