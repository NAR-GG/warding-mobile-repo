import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness(['deleteNotification', 'fetchNotifications', 'markAllNotificationsRead', 'markNotificationRead']);

const load = () => import('./actions');
const T = { token: 'tok' };

beforeEach(() => resetHarness());

test('전체 읽음: COMMUNITY 묶음으로 보내고 성공하면 다시 그린다', async () => {
  const a = await load();
  harness.impl.markAllNotificationsRead = () => okOf(null);
  assert.equal(await a.markAllRead(), true);
  assert.deepEqual(harness.calls, [{ name: 'markAllNotificationsRead', args: [{ group: 'COMMUNITY' }, T] }]);
  assert.deepEqual(harness.revalidated, ['/notifications']);
});

test('전체 읽음: 실패·비로그인은 false 이고 다시 그리지 않는다', async () => {
  const a = await load();
  harness.impl.markAllNotificationsRead = () => failOf('server', 500);
  assert.equal(await a.markAllRead(), false);
  resetHarness(null);
  assert.equal(await a.markAllRead(), false);
  assert.equal(harness.calls.length, 0);
  assert.deepEqual(harness.revalidated, []);
});

test('단건 읽음: 결과와 무관하게 다시 그린다', async () => {
  const a = await load();
  harness.impl.markNotificationRead = () => failOf('server', 500);
  await a.markRead(4);
  assert.deepEqual(harness.calls, [{ name: 'markNotificationRead', args: [4, T] }]);
  assert.deepEqual(harness.revalidated, ['/notifications']);
});

test('단건 읽음: 비로그인이면 아무것도 하지 않는다', async () => {
  const a = await load();
  resetHarness(null);
  await a.markRead(4);
  assert.equal(harness.calls.length, 0);
  assert.deepEqual(harness.revalidated, []);
});

test('삭제: 성공 true 와 다시 그리기, 실패·비로그인 false', async () => {
  const a = await load();
  harness.impl.deleteNotification = () => okOf(null);
  assert.equal(await a.removeNotification(6), true);
  assert.deepEqual(harness.calls, [{ name: 'deleteNotification', args: [6, T] }]);
  assert.deepEqual(harness.revalidated, ['/notifications']);
  harness.revalidated.length = 0;
  harness.impl.deleteNotification = () => failOf('server', 404);
  assert.equal(await a.removeNotification(6), false);
  assert.deepEqual(harness.revalidated, []);
  resetHarness(null);
  assert.equal(await a.removeNotification(6), false);
});

test('다음 페이지: COMMUNITY 묶음·페이지 번호·no-store 로 받는다', async () => {
  const a = await load();
  harness.impl.fetchNotifications = () => okOf({ page: 2 });
  assert.deepEqual(await a.loadNotificationsPage(2), { page: 2 });
  assert.deepEqual(harness.calls, [
    { name: 'fetchNotifications', args: [{ group: 'COMMUNITY', page: 2 }, { token: 'tok', cache: 'no-store' }] },
  ]);
});

test('다음 페이지: 실패·비로그인은 null', async () => {
  const a = await load();
  harness.impl.fetchNotifications = () => failOf('network');
  assert.equal(await a.loadNotificationsPage(1), null);
  resetHarness(null);
  assert.equal(await a.loadNotificationsPage(1), null);
  assert.equal(harness.calls.length, 0);
});
