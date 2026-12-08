import test, { beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness(['fetchAds','fetchHomeNews','fetchMyPlayerSubscriptions','fetchMyProfile','fetchMySoloRank','fetchNotifications','fetchOnboardingTeams','fetchPosts','fetchPromotedNotices','fetchRecentRatings','fetchScheduleFilters','fetchSchedulesByDate','fetchShortsPage','fetchStandings']);

const load = () => import('./load');

const leagues = [
  { code: 'ALL', name: '전체', standings: null },
  { code: 'LCK', name: 'LCK', standings: true },
  { code: 'LPL', name: 'LPL', standings: false },
  { code: 'WORLDS', name: '', standings: true },
  { code: 'MSI', name: 'MSI', standings: null },
];

const wireAll = () => {
  harness.impl.fetchScheduleFilters = () => okOf({ leagues, defaultLeague: 'LCK' });
  harness.impl.fetchPromotedNotices = () => okOf([{ id: 1 }, { id: 2 }]);
  harness.impl.fetchNotifications = () => okOf({ unreadCount: 7 });
  harness.impl.fetchMyPlayerSubscriptions = () => okOf([{ id: 1, subscribed: true }, { id: 2, subscribed: false }]);
  harness.impl.fetchMySoloRank = () => okOf({ live: ['L'], finished: ['F'] });
  harness.impl.fetchSchedulesByDate = () =>
    okOf([
      { matchId: 'a', matchStatus: 'scheduled' },
      { matchId: 'b', matchStatus: 'LIVE' },
      { matchId: 'c', matchStatus: 'finished' },
    ]);
  harness.impl.fetchStandings = (code) => okOf({ code });
  harness.impl.fetchPosts = () => okOf({ posts: ['p1', 'p2'] });
  harness.impl.fetchRecentRatings = () => okOf(['r1', 'r2', 'r3', 'r4', 'r5', 'r6']);
  harness.impl.fetchHomeNews = () => okOf(['n1']);
  harness.impl.fetchMyProfile = () => okOf({ favoriteTeamId: 9 });
  harness.impl.fetchOnboardingTeams = () =>
    okOf([
      { id: 9, code: 'hle', imageUrl: 'https://img/hle.png' },
      { id: 10, code: '', imageUrl: 'https://img/none.png' },
      { id: 11, code: 'dk', imageUrl: '' },
    ]);
  harness.impl.fetchShortsPage = (q) => {
    const teamCode = (q as { teamCode?: string }).teamCode;
    return okOf({ videos: teamCode === undefined ? ['all'] : [{ videoId: 1, teamCode }] });
  };
  harness.impl.fetchAds = () =>
    okOf([
      { id: 1, placement: 'home' },
      { id: 2, placement: 'popup' },
    ]);
};

const callsOf = (name: string) => harness.calls.filter((c) => c.name === name);

beforeEach(() => {
  mock.timers.reset();
  resetHarness();
});

test('솔랭: 구독 중인 선수만 남기고 진행·종료 경기를 담는다', async () => {
  const { loadSolo } = await load();
  harness.impl.fetchMyPlayerSubscriptions = () => okOf([{ id: 1, subscribed: true }, { id: 2, subscribed: false }]);
  harness.impl.fetchMySoloRank = () => okOf({ live: ['L'], finished: ['F'] });
  const now = new Date('2026-12-07T00:00:00Z');
  assert.deepEqual(await loadSolo('tok', now), { subscribed: [{ id: 1, subscribed: true }], live: ['L'], finished: ['F'] });
  assert.deepEqual(harness.calls, [
    { name: 'fetchMyPlayerSubscriptions', args: [{ token: 'tok', cache: 'no-store' }] },
    { name: 'fetchMySoloRank', args: [now, { token: 'tok', cache: 'no-store' }] },
  ]);
});

test('솔랭: 토큰이 없으면 아무것도 부르지 않는다', async () => {
  const { loadSolo } = await load();
  assert.deepEqual(await loadSolo(null, new Date()), { subscribed: [], live: [], finished: [] });
  assert.equal(harness.calls.length, 0);
});

test('솔랭: withSubs false 면 구독을 생략한다', async () => {
  const { loadSolo } = await load();
  harness.impl.fetchMySoloRank = () => okOf({ live: [], finished: ['F'] });
  assert.deepEqual(await loadSolo('tok', new Date(), false), { subscribed: [], live: [], finished: ['F'] });
  assert.deepEqual(harness.calls.map((c) => c.name), ['fetchMySoloRank']);
});

test('솔랭: 각 호출이 실패하면 그 몫만 빈 값', async () => {
  const { loadSolo } = await load();
  harness.impl.fetchMyPlayerSubscriptions = () => failOf('server', 500);
  harness.impl.fetchMySoloRank = () => okOf({ live: ['L'], finished: [] });
  assert.deepEqual(await loadSolo('tok', new Date()), { subscribed: [], live: ['L'], finished: [] });
  harness.impl.fetchMyPlayerSubscriptions = () => okOf([{ id: 1, subscribed: true }]);
  harness.impl.fetchMySoloRank = () => failOf('network');
  assert.deepEqual(await loadSolo('tok', new Date()), { subscribed: [{ id: 1, subscribed: true }], live: [], finished: [] });
});

test('홈: 로그인 상태의 모든 섹션을 조립한다', async () => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-07T20:00:00Z') });
  const { loadHome } = await load();
  wireAll();
  const h = await loadHome({});
  assert.equal(h.loggedIn, true);
  assert.deepEqual(h.notices, [{ id: 1 }, { id: 2 }]);
  assert.equal(h.unreadCount, 7);
  assert.deepEqual(h.solo, { subscribed: [{ id: 1, subscribed: true }], live: ['L'], finished: ['F'] });
  assert.deepEqual(h.todayMatches.map((m) => m.matchId), ['b', 'a', 'c']);
  assert.deepEqual(h.posts, ['p1', 'p2']);
  assert.deepEqual(h.reviews, ['r1', 'r2', 'r3', 'r4']);
  assert.deepEqual(h.news, ['n1']);
  assert.deepEqual(h.shorts, { all: ['all'], teamCode: 'hle', team: [{ videoId: 1, teamCode: 'hle' }] });
  assert.deepEqual(h.ads, { home: { id: 1, placement: 'home' }, popup: { id: 2, placement: 'popup' } });
  assert.deepEqual(h.teamLogos, { HLE: 'https://img/hle.png' });
  assert.equal(h.now.getTime(), new Date('2026-12-07T20:00:00Z').getTime());
});

test('홈: 순위표 칩은 ALL·정보 없는 리그를 빼고 이름이 비면 월즈·코드로 채운다', async () => {
  const { loadHome } = await load();
  wireAll();
  const h = await loadHome({});
  assert.deepEqual(h.standings.chips, [
    { code: 'LCK', label: 'LCK', selectable: true },
    { code: 'LPL', label: 'LPL', selectable: false },
    { code: 'WORLDS', label: '월즈', selectable: true },
  ]);
  assert.equal(h.standings.selected, 'LCK');
  assert.deepEqual(h.standings.result, { code: 'LCK' });
  assert.deepEqual(callsOf('fetchStandings')[0]?.args, ['LCK', { revalidate: 60 }]);
});

test('홈: 쿼리의 리그가 선택 가능하면 그 리그, 불가능하면 서버 기본', async () => {
  const { loadHome } = await load();
  wireAll();
  assert.equal((await loadHome({ league: 'WORLDS' })).standings.selected, 'WORLDS');
  assert.equal((await loadHome({ league: 'LPL' })).standings.selected, 'LCK');
  assert.equal((await loadHome({ league: 'ZZZ' })).standings.selected, 'LCK');
});

test('홈: 선택 가능한 리그가 없으면 순위표를 부르지 않는다', async () => {
  const { loadHome } = await load();
  wireAll();
  harness.impl.fetchScheduleFilters = () => okOf({ leagues: [{ code: 'LPL', name: 'LPL', standings: false }], defaultLeague: 'LCK' });
  const h = await loadHome({});
  assert.equal(h.standings.selected, null);
  assert.equal(h.standings.result, null);
  assert.equal(callsOf('fetchStandings').length, 0);
});

test('홈: 필터 조회가 실패하면 리그 없이 기본 리그 코드로 일정을 부른다', async () => {
  const { loadHome } = await load();
  wireAll();
  harness.impl.fetchScheduleFilters = () => failOf('server', 500);
  const h = await loadHome({});
  assert.deepEqual(h.standings.chips, []);
  assert.equal(h.standings.selected, null);
  const sent = (callsOf('fetchSchedulesByDate')[0]?.args[0] as { leagues: string[] }).leagues;
  assert.ok(sent.length > 0);
  assert.equal(sent.includes('ALL'), false);
});

test('홈: 오늘 일정은 서버 리그 코드(ALL 제외)와 기기 날짜로 부른다', async () => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-07T20:00:00Z') });
  const { loadHome } = await load();
  wireAll();
  await loadHome({});
  assert.deepEqual(callsOf('fetchSchedulesByDate')[0]?.args, [
    { date: '2026-12-08', leagues: ['LCK', 'LPL', 'WORLDS', 'MSI'], utcOffset: 540 },
    { cache: 'no-store' },
  ]);
});

test('홈: 쿠키 오프셋이 오늘 날짜를 바꾼다(미국 서부 -480 이면 12-07)', async () => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-07T20:00:00Z') });
  const { loadHome } = await load();
  wireAll();
  harness.cookies.warding_utc_offset = '-480';
  await loadHome({});
  const arg = callsOf('fetchSchedulesByDate')[0]?.args[0] as { date: string; utcOffset: number };
  assert.equal(arg.date, '2026-12-07');
  assert.equal(arg.utcOffset, -480);
});

test('홈: 비로그인은 로그인 전용 API 를 부르지 않고 캐시 옵션을 쓴다', async () => {
  const { loadHome } = await load();
  resetHarness(null);
  wireAll();
  const h = await loadHome({});
  assert.equal(h.loggedIn, false);
  assert.equal(h.unreadCount, 0);
  assert.deepEqual(h.solo, { subscribed: [], live: [], finished: [] });
  assert.deepEqual(h.shorts, { all: ['all'], teamCode: null, team: [] });
  for (const n of ['fetchNotifications', 'fetchMyPlayerSubscriptions', 'fetchMySoloRank', 'fetchMyProfile']) {
    assert.equal(callsOf(n).length, 0, n);
  }
  assert.deepEqual(callsOf('fetchPosts')[0]?.args, [{ size: 4 }, { revalidate: 15 }]);
  assert.deepEqual(callsOf('fetchRecentRatings')[0]?.args, [{ size: 20 }, { revalidate: 30 }]);
});

test('홈: 로그인 상태는 글·한줄평·알림을 토큰과 no-store 로 받는다', async () => {
  const { loadHome } = await load();
  wireAll();
  await loadHome({});
  assert.deepEqual(callsOf('fetchPosts')[0]?.args, [{ size: 4 }, { token: 'tok', cache: 'no-store' }]);
  assert.deepEqual(callsOf('fetchRecentRatings')[0]?.args, [{ size: 20 }, { token: 'tok', cache: 'no-store' }]);
  assert.deepEqual(callsOf('fetchNotifications')[0]?.args, [{ size: 1 }, { token: 'tok', cache: 'no-store' }]);
});

test('홈: 한 섹션이 실패해도 나머지는 그려진다(실패 섹션은 빈 값)', async () => {
  const { loadHome } = await load();
  wireAll();
  for (const n of ['fetchPromotedNotices', 'fetchNotifications', 'fetchSchedulesByDate', 'fetchPosts', 'fetchRecentRatings', 'fetchHomeNews', 'fetchAds', 'fetchStandings']) {
    harness.impl[n] = () => failOf('server', 500);
  }
  const h = await loadHome({});
  assert.deepEqual(h.notices, []);
  assert.equal(h.unreadCount, 0);
  assert.deepEqual(h.todayMatches, []);
  assert.equal(h.posts, null);
  assert.deepEqual(h.reviews, []);
  assert.deepEqual(h.news, []);
  assert.deepEqual(h.ads, { home: null, popup: null });
  assert.equal(h.standings.result, null);
  assert.deepEqual(h.shorts.all, ['all']);
  assert.deepEqual(h.solo.live, ['L']);
});

test('홈: 공지가 비어 있으면 빈 목록, 광고에 해당 자리가 없으면 null', async () => {
  const { loadHome } = await load();
  wireAll();
  harness.impl.fetchPromotedNotices = () => okOf([]);
  harness.impl.fetchAds = () => okOf([{ id: 1, placement: 'home' }]);
  const h = await loadHome({});
  assert.deepEqual(h.notices, []);
  assert.deepEqual(h.ads, { home: { id: 1, placement: 'home' }, popup: null });
});

test('홈: 응원팀 코드는 프로필의 팀 id 로 찾고, 못 찾으면 null 이라 팀 쇼츠를 받지 않는다', async () => {
  const { loadHome } = await load();
  wireAll();
  harness.impl.fetchMyProfile = () => okOf({ favoriteTeamId: null });
  let h = await loadHome({});
  assert.equal(h.shorts.teamCode, null);
  assert.equal(callsOf('fetchShortsPage').length, 1);
  harness.calls.length = 0;
  harness.impl.fetchMyProfile = () => okOf({ favoriteTeamId: 999 });
  h = await loadHome({});
  assert.equal(h.shorts.teamCode, null);
  harness.calls.length = 0;
  harness.impl.fetchMyProfile = () => failOf('server', 500);
  h = await loadHome({});
  assert.equal(h.shorts.teamCode, null);
});

test('홈: 쇼츠는 10개씩 받고 팀 쇼츠에는 teamCode 를 싣는다', async () => {
  const { loadHome } = await load();
  wireAll();
  await loadHome({});
  assert.deepEqual(callsOf('fetchShortsPage').map((c) => c.args), [
    [{ size: 10 }, { revalidate: 60 }],
    [{ size: 30, teamCode: 'hle' }, { revalidate: 60 }],
  ]);
});

test('홈: 팀 쇼츠는 응답의 teamCode 로 한 번 더 거르고 10개로 자른다', async () => {
  const { loadHome } = await load();
  wireAll();
  const mk = (id: number, teamCode: string) => ({ videoId: id, teamCode });
  harness.impl.fetchShortsPage = (q) =>
    okOf({ videos: (q as { teamCode?: string }).teamCode === undefined ? [] : [mk(1, 'hle'), mk(2, ''), mk(3, 'dk'), ...Array.from({ length: 12 }, (_, i) => mk(10 + i, 'hle'))], last: true });
  const h = await loadHome({});
  assert.equal(h.shorts.team.length, 10);
  assert.ok(h.shorts.team.every((v) => (v as unknown as { teamCode: string }).teamCode === 'hle'));
});

test('홈: 팀 조회가 실패하면 로고 맵은 빈 객체', async () => {
  const { loadHome } = await load();
  wireAll();
  harness.impl.fetchOnboardingTeams = () => failOf('network');
  const h = await loadHome({});
  assert.deepEqual(h.teamLogos, {});
});
