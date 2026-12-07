import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness([
  'fetchMatchSubscriptionStatus',
  'fetchSubscribedMatchIds',
  'subscribeMatch',
  'unsubscribeMatch',
  'updateMatchAlarms',
]);

const load = () => import('./actions');
const T = { token: 'tok' };
const flags = { setStart: true, setEnd: false, liveEvent: true, kill: false, baron: true, dragon: false, tower: true, inhibitor: false };

beforeEach(() => resetHarness());

test('구독 여부: 목록에 경기 id 가 있으면 true, 없으면 false', async () => {
  const a = await load();
  harness.impl.fetchSubscribedMatchIds = () => okOf(['1', '2']);
  assert.equal(await a.matchAlarmOnAction('2'), true);
  assert.equal(await a.matchAlarmOnAction('3'), false);
  assert.deepEqual(harness.calls[0], { name: 'fetchSubscribedMatchIds', args: [{ token: 'tok', cache: 'no-store' }] });
});

test('구독 여부: 실패·비로그인·빈 id 는 null', async () => {
  const a = await load();
  harness.impl.fetchSubscribedMatchIds = () => failOf('server', 500);
  assert.equal(await a.matchAlarmOnAction('1'), null);
  assert.equal(await a.matchAlarmOnAction(''), null);
  assert.equal(await a.matchAlarmOnAction(1 as unknown as string), null);
  harness.calls.length = 0;
  resetHarness(null);
  assert.equal(await a.matchAlarmOnAction('1'), null);
  assert.equal(harness.calls.length, 0);
});

test('토글 상태: 여덟 개 플래그만 골라 돌려준다', async () => {
  const a = await load();
  harness.impl.fetchMatchSubscriptionStatus = () => okOf({ ...flags, extra: 'x', subscribed: true });
  assert.deepEqual(await a.matchAlarmStatusAction('5'), flags);
  assert.deepEqual(harness.calls, [{ name: 'fetchMatchSubscriptionStatus', args: ['5', { token: 'tok', cache: 'no-store' }] }]);
});

test('토글 상태: 실패·비로그인·빈 id 는 null', async () => {
  const a = await load();
  harness.impl.fetchMatchSubscriptionStatus = () => failOf('network');
  assert.equal(await a.matchAlarmStatusAction('5'), null);
  assert.equal(await a.matchAlarmStatusAction(''), null);
  harness.calls.length = 0;
  resetHarness(null);
  assert.equal(await a.matchAlarmStatusAction('5'), null);
  assert.equal(harness.calls.length, 0);
});

test('알림 저장: 처음이면 subscribe, 이미 구독 중이면 update', async () => {
  const a = await load();
  harness.impl.subscribeMatch = () => ({ ok: true });
  harness.impl.updateMatchAlarms = () => ({ ok: true });
  assert.deepEqual(await a.saveMatchAlarmAction('5', false, flags), { kind: 'ok' });
  assert.deepEqual(await a.saveMatchAlarmAction('5', true, flags), { kind: 'ok' });
  assert.deepEqual(harness.calls, [
    { name: 'subscribeMatch', args: ['5', flags, T] },
    { name: 'updateMatchAlarms', args: ['5', flags, T] },
  ]);
});

test('알림 저장: 401 은 unauthorized, 그 외 실패는 failed', async () => {
  const a = await load();
  harness.impl.subscribeMatch = () => failOf('unauthorized', 401);
  assert.deepEqual(await a.saveMatchAlarmAction('5', false, flags), { kind: 'unauthorized' });
  harness.impl.updateMatchAlarms = () => failOf('server', 500);
  assert.deepEqual(await a.saveMatchAlarmAction('5', true, flags), { kind: 'failed' });
});

test('알림 저장: 빈 id 는 failed, 비로그인은 unauthorized, 서버 호출 없음', async () => {
  const a = await load();
  assert.deepEqual(await a.saveMatchAlarmAction('', false, flags), { kind: 'failed' });
  resetHarness(null);
  assert.deepEqual(await a.saveMatchAlarmAction('5', false, flags), { kind: 'unauthorized' });
  assert.equal(harness.calls.length, 0);
});

test('알림 해제: 성공·401·실패·빈 id·비로그인', async () => {
  const a = await load();
  harness.impl.unsubscribeMatch = () => ({ ok: true });
  assert.deepEqual(await a.removeMatchAlarmAction('5'), { kind: 'ok' });
  assert.deepEqual(harness.calls, [{ name: 'unsubscribeMatch', args: ['5', T] }]);
  harness.impl.unsubscribeMatch = () => failOf('unauthorized', 401);
  assert.deepEqual(await a.removeMatchAlarmAction('5'), { kind: 'unauthorized' });
  harness.impl.unsubscribeMatch = () => failOf('parse');
  assert.deepEqual(await a.removeMatchAlarmAction('5'), { kind: 'failed' });
  harness.calls.length = 0;
  assert.deepEqual(await a.removeMatchAlarmAction(''), { kind: 'failed' });
  resetHarness(null);
  assert.deepEqual(await a.removeMatchAlarmAction('5'), { kind: 'unauthorized' });
  assert.equal(harness.calls.length, 0);
});
