import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness(['fetchAds','fetchHomeNews','fetchMyPlayerSubscriptions','fetchMyProfile','fetchMySoloRank','fetchNotifications','fetchOnboardingTeams','fetchPosts','fetchPromotedNotices','fetchRecentRatings','fetchScheduleFilters','fetchSchedulesByDate','fetchShortsPage','fetchStandings']);

const load = () => import('./actions');

beforeEach(() => resetHarness());

test('솔랭 새로고침: 구독 포함이면 두 API 를 모두 부른다', async () => {
  const { refreshSoloAction } = await load();
  harness.impl.fetchMyPlayerSubscriptions = () => okOf([{ id: 1, subscribed: true }, { id: 2, subscribed: false }]);
  harness.impl.fetchMySoloRank = () => okOf({ live: ['L'], finished: ['F'] });
  assert.deepEqual(await refreshSoloAction(true), { subscribed: [{ id: 1, subscribed: true }], live: ['L'], finished: ['F'] });
  assert.deepEqual(harness.calls.map((c) => c.name), ['fetchMyPlayerSubscriptions', 'fetchMySoloRank']);
});

test('솔랭 새로고침: withSubs 가 false 면 구독을 받지 않고 빈 배열', async () => {
  const { refreshSoloAction } = await load();
  harness.impl.fetchMySoloRank = () => okOf({ live: [], finished: ['F'] });
  assert.deepEqual(await refreshSoloAction(false), { subscribed: [], live: [], finished: ['F'] });
  assert.deepEqual(harness.calls.map((c) => c.name), ['fetchMySoloRank']);
});

test('솔랭 새로고침: true 가 아닌 값(문자열 등)은 구독을 받지 않는다', async () => {
  const { refreshSoloAction } = await load();
  harness.impl.fetchMySoloRank = () => okOf({ live: [], finished: [] });
  await refreshSoloAction('true' as unknown as boolean);
  assert.deepEqual(harness.calls.map((c) => c.name), ['fetchMySoloRank']);
});

test('솔랭 새로고침: API 가 던지면 null', async () => {
  const { refreshSoloAction } = await load();
  assert.equal(await refreshSoloAction(true), null);
});

test('솔랭 새로고침: 비로그인이면 아무것도 부르지 않고 빈 값', async () => {
  const { refreshSoloAction } = await load();
  resetHarness(null);
  assert.deepEqual(await refreshSoloAction(true), { subscribed: [], live: [], finished: [] });
  assert.equal(harness.calls.length, 0);
});

test('솔랭 새로고침: 실패 Result 는 빈 값으로 접는다', async () => {
  const { refreshSoloAction } = await load();
  harness.impl.fetchMyPlayerSubscriptions = () => failOf('server', 500);
  harness.impl.fetchMySoloRank = () => failOf('network');
  assert.deepEqual(await refreshSoloAction(true), { subscribed: [], live: [], finished: [] });
});
