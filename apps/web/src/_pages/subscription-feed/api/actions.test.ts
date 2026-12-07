import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness([
  'deleteAllNotifications',
  'deleteNotification',
  'fetchNotifications',
  'markAllNotificationsRead',
  'markNotificationRead',
]);

const load = () => import('./actions');
const T = { token: 'tok' };

beforeEach(() => resetHarness());

test('다음 페이지: 페이지 크기와 토큰·no-store 로 받는다', async () => {
  const a = await load();
  const { FEED_PAGE_SIZE } = await import('../lib/feed');
  harness.impl.fetchNotifications = () => okOf({ page: 3 });
  assert.deepEqual(await a.loadFeedPage(3), { page: 3 });
  assert.deepEqual(harness.calls, [
    { name: 'fetchNotifications', args: [{ page: 3, size: FEED_PAGE_SIZE }, { token: 'tok', cache: 'no-store' }] },
  ]);
});

test('다음 페이지: 실패·비로그인은 null', async () => {
  const a = await load();
  harness.impl.fetchNotifications = () => failOf('server', 500);
  assert.equal(await a.loadFeedPage(1), null);
  resetHarness(null);
  assert.equal(await a.loadFeedPage(1), null);
  assert.equal(harness.calls.length, 0);
});

test('새로고침은 0 페이지부터', async () => {
  const a = await load();
  harness.impl.fetchNotifications = () => okOf({ page: 0 });
  await a.reloadFeed();
  assert.equal((harness.calls[0]?.args[0] as { page: number }).page, 0);
});

test('단건 읽음: 토큰으로 부르고, 비로그인이면 부르지 않는다', async () => {
  const a = await load();
  harness.impl.markNotificationRead = () => failOf('server', 500);
  await a.markFeedRead(5);
  assert.deepEqual(harness.calls, [{ name: 'markNotificationRead', args: [5, T] }]);
  harness.calls.length = 0;
  resetHarness(null);
  await a.markFeedRead(5);
  assert.equal(harness.calls.length, 0);
});

test('단건 삭제: 서버 성공 여부를 그대로 돌려준다', async () => {
  const a = await load();
  harness.impl.deleteNotification = () => okOf(null);
  assert.equal(await a.removeFeedNotification(2), true);
  assert.deepEqual(harness.calls, [{ name: 'deleteNotification', args: [2, T] }]);
  harness.impl.deleteNotification = () => failOf('server', 500);
  assert.equal(await a.removeFeedNotification(2), false);
  resetHarness(null);
  assert.equal(await a.removeFeedNotification(2), false);
});

test('전체 삭제: 성공 여부, 비로그인 false', async () => {
  const a = await load();
  harness.impl.deleteAllNotifications = () => okOf(null);
  assert.equal(await a.clearFeed(), true);
  assert.deepEqual(harness.calls, [{ name: 'deleteAllNotifications', args: [T] }]);
  harness.impl.deleteAllNotifications = () => failOf('network');
  assert.equal(await a.clearFeed(), false);
  harness.calls.length = 0;
  resetHarness(null);
  assert.equal(await a.clearFeed(), false);
  assert.equal(harness.calls.length, 0);
});

test('나갈 때 전체 읽음: group 없는 빈 객체로 보낸다', async () => {
  const a = await load();
  harness.impl.markAllNotificationsRead = () => okOf(null);
  await a.markFeedAllReadOnExit();
  assert.deepEqual(harness.calls, [{ name: 'markAllNotificationsRead', args: [{}, T] }]);
  harness.calls.length = 0;
  resetHarness(null);
  await a.markFeedAllReadOnExit();
  assert.equal(harness.calls.length, 0);
});
