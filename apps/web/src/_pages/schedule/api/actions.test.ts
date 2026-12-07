import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness(['fetchMatches', 'fetchScheduleCalendar', 'fetchScheduleFilters', 'fetchSubscribedMatchIds']);

const load = () => import('./actions');
const NS = { cache: 'no-store' };

const match = (id: string, date: string, teamA = 'T1', teamB = 'GEN') => ({
  matchId: id,
  date,
  leagueInfo: 'LCK',
  teamA: { teamName: teamA },
  teamB: { teamName: teamB },
});

const page = (matches: unknown[], extra: Record<string, unknown> = {}) => ({
  matches,
  nextCursor: null,
  hasNext: false,
  prevCursor: null,
  hasPrev: false,
  ...extra,
});

const valid = () => ({
  dir: 'future',
  filter: { league: 'LCK', season: 2026, sort: 1, teams: [] as unknown[] },
  anchor: '2026-12-07',
  today: '2026-12-07',
  nextCursor: 'c1',
  prevCursor: null as string | null,
  leagueName: 'LCK',
});

beforeEach(() => resetHarness());

test('이어 받기: 올바른 입력이면 쿠키 오프셋과 커서로 요청하고 청크를 돌려준다', async () => {
  const a = await load();
  harness.cookies.warding_utc_offset = '-480';
  const ms = [1, 2, 3, 4, 5].map((n) => match(`m${n}`, '2026-12-08'));
  harness.impl.fetchMatches = () => okOf(page(ms, { nextCursor: 'c2', hasNext: true }));
  const r = await a.loadMoreAction(valid());
  assert.deepEqual(r, {
    ok: true,
    chunk: { matches: ms, nextCursor: 'c2', hasFuture: true, prevCursor: null, hasPast: false },
  });
  assert.deepEqual(harness.calls, [
    {
      name: 'fetchMatches',
      args: [{ league: 'LCK', size: 50, seasonYear: 2026, utcOffset: -480, cursor: 'c1', from: '2026-12-07' }, NS],
    },
  ]);
});

test('이어 받기: 쿠키가 없으면 KST(540) 이고, 이상한 쿠키도 540', async () => {
  const a = await load();
  harness.impl.fetchMatches = () => okOf(page([1, 2, 3, 4, 5].map((n) => match(`m${n}`, '2026-12-08'))));
  await a.loadMoreAction(valid());
  harness.cookies.warding_utc_offset = '9999';
  await a.loadMoreAction(valid());
  const offsets = harness.calls.map((c) => (c.args[0] as { utcOffset: number }).utcOffset);
  assert.deepEqual(offsets, [540, 540]);
});

test('이어 받기: 과거 방향은 before 커서를 쓴다', async () => {
  const a = await load();
  const input = { ...valid(), dir: 'past', nextCursor: null, prevCursor: 'p1' };
  harness.impl.fetchMatches = () =>
    okOf(page([1, 2, 3, 4, 5].map((n) => match(`m${n}`, '2026-12-01')), { prevCursor: 'p0', hasPrev: true }));
  const r = (await a.loadMoreAction(input)) as { ok: true; chunk: { prevCursor: string; hasPast: boolean } };
  assert.equal(r.ok, true);
  assert.equal(r.chunk.prevCursor, 'p0');
  assert.equal(r.chunk.hasPast, true);
  assert.deepEqual(harness.calls[0]?.args[0], { league: 'LCK', size: 50, seasonYear: 2026, utcOffset: 540, before: 'p1' });
});

test('이어 받기: 객체가 아닌 입력은 ok:false', async () => {
  const a = await load();
  for (const v of [null, undefined, 'x', 5, true]) assert.deepEqual(await a.loadMoreAction(v), { ok: false });
  assert.equal(harness.calls.length, 0);
});

test('이어 받기: 방향·필터·날짜·커서가 틀리면 ok:false 이고 요청하지 않는다', async () => {
  const a = await load();
  const bad: Array<[string, (v: ReturnType<typeof valid>) => unknown]> = [
    ['dir 없음', (v) => ({ ...v, dir: 'up' })],
    ['filter 없음', (v) => ({ ...v, filter: undefined })],
    ['league 숫자', (v) => ({ ...v, filter: { ...v.filter, league: 3 } })],
    ['league 특수문자', (v) => ({ ...v, filter: { ...v.filter, league: 'LCK;drop' } })],
    ['league 빈값', (v) => ({ ...v, filter: { ...v.filter, league: '' } })],
    ['league 41자', (v) => ({ ...v, filter: { ...v.filter, league: 'A'.repeat(41) } })],
    ['anchor 형식', (v) => ({ ...v, anchor: '2026-13-01' })],
    ['today 형식', (v) => ({ ...v, today: '2026-02-30' })],
    ['nextCursor 숫자', (v) => ({ ...v, nextCursor: 5 })],
    ['nextCursor 빈문자', (v) => ({ ...v, nextCursor: '' })],
    ['nextCursor 401자', (v) => ({ ...v, nextCursor: 'x'.repeat(401) })],
    ['prevCursor 숫자', (v) => ({ ...v, prevCursor: 5 })],
    ['future 인데 nextCursor null', (v) => ({ ...v, nextCursor: null })],
    ['past 인데 prevCursor null', (v) => ({ ...v, dir: 'past', nextCursor: null, prevCursor: null })],
    ['season 1999', (v) => ({ ...v, filter: { ...v.filter, season: 1999 } })],
    ['season 2101', (v) => ({ ...v, filter: { ...v.filter, season: 2101 } })],
    ['season 소수', (v) => ({ ...v, filter: { ...v.filter, season: 2026.5 } })],
    ['season 문자', (v) => ({ ...v, filter: { ...v.filter, season: 'abc' } })],
  ];
  for (const [label, make] of bad) {
    assert.deepEqual(await a.loadMoreAction(make(valid())), { ok: false }, label);
  }
  assert.equal(harness.calls.length, 0);
});

test('이어 받기: 시즌 경계 2000·2100 은 통과, 커서 400자는 통과', async () => {
  const a = await load();
  harness.impl.fetchMatches = () => okOf(page([1, 2, 3, 4, 5].map((n) => match(`m${n}`, '2026-12-08'))));
  for (const season of [2000, 2100]) {
    const r = await a.loadMoreAction({ ...valid(), filter: { ...valid().filter, season } });
    assert.equal((r as { ok: boolean }).ok, true, String(season));
  }
  const r = await a.loadMoreAction({ ...valid(), nextCursor: 'x'.repeat(400) });
  assert.equal((r as { ok: boolean }).ok, true);
});

test('이어 받기: 문자열 시즌도 숫자로 받는다(쿼리에서 온 값)', async () => {
  const a = await load();
  harness.impl.fetchMatches = () => okOf(page([1, 2, 3, 4, 5].map((n) => match(`m${n}`, '2026-12-08'))));
  await a.loadMoreAction({ ...valid(), filter: { ...valid().filter, season: '2025' } });
  assert.equal((harness.calls[0]?.args[0] as { seasonYear: number }).seasonYear, 2025);
});

test('이어 받기: 팀 필터는 문자열만, 80자 이하, 30개까지 받아 이름으로 거른다', async () => {
  const a = await load();
  const teams = ['T1', 5, 'x'.repeat(81), ...Array.from({ length: 40 }, (_, i) => `팀${i}`)];
  const ms = [
    match('a', '2026-12-08', 'T1', 'GEN'),
    match('b', '2026-12-08', 'DK', 'GEN'),
    match('c', '2026-12-08', 'DK', 'T1'),
    match('d', '2026-12-08', 'KT', '팀0'),
    match('e', '2026-12-08', 'KT', '팀35'),
  ];
  harness.impl.fetchMatches = () => okOf(page(ms));
  const r = (await a.loadMoreAction({ ...valid(), filter: { ...valid().filter, teams } })) as {
    ok: true;
    chunk: { matches: { matchId: string }[] };
  };
  assert.deepEqual(r.chunk.matches.map((m) => m.matchId), ['a', 'c', 'd']);
});

test('이어 받기: leagueName 은 80자로 잘라 안전망 필터에 쓴다', async () => {
  const a = await load();
  const ms = [match('a', '2026-12-08'), { ...match('b', '2026-12-08'), leagueInfo: 'LPL' }];
  harness.impl.fetchMatches = () => okOf(page(ms));
  const r = (await a.loadMoreAction({ ...valid(), leagueName: 'LCK' })) as { chunk: { matches: { matchId: string }[] } };
  assert.deepEqual(r.chunk.matches.map((m) => m.matchId), ['a']);
  const r2 = (await a.loadMoreAction({ ...valid(), leagueName: 5 })) as { chunk: { matches: { matchId: string }[] } };
  assert.deepEqual(r2.chunk.matches.map((m) => m.matchId), ['a', 'b']);
});

test('이어 받기: 첫 요청이 실패하면 ok:false', async () => {
  const a = await load();
  harness.impl.fetchMatches = () => failOf('server', 500);
  assert.deepEqual(await a.loadMoreAction(valid()), { ok: false });
});

test('팀 목록: 리그 코드를 검증하고 1시간 캐시로 받는다', async () => {
  const a = await load();
  harness.impl.fetchScheduleFilters = () => okOf({ teams: [{ id: 1 }] });
  assert.deepEqual(await a.loadTeamsAction('LCK'), { ok: true, teams: [{ id: 1 }] });
  assert.deepEqual(harness.calls, [{ name: 'fetchScheduleFilters', args: ['LCK', { revalidate: 3600 }] }]);
});

test('팀 목록: 잘못된 리그·실패는 ok:false', async () => {
  const a = await load();
  for (const l of ['', 'LCK/../x', 'a b', 'A'.repeat(41), 5 as unknown as string]) {
    assert.deepEqual(await a.loadTeamsAction(l), { ok: false }, String(l));
  }
  assert.equal(harness.calls.length, 0);
  harness.impl.fetchScheduleFilters = () => okOf({ teams: [] });
  assert.deepEqual(await a.loadTeamsAction('A'.repeat(40)), { ok: true, teams: [] });
  harness.impl.fetchScheduleFilters = () => failOf('network');
  assert.deepEqual(await a.loadTeamsAction('LCK'), { ok: false });
});

test('캘린더 칩: 날짜별 청·적 팀 코드로 접는다', async () => {
  const a = await load();
  harness.cookies.warding_utc_offset = '345';
  harness.impl.fetchScheduleCalendar = () =>
    okOf([
      { date: '2026-12-07', matches: [{ blueTeamCode: 'T1', redTeamCode: 'GEN' }, { blueTeamCode: 'DK', redTeamCode: 'KT' }] },
      { date: '2026-12-08', matches: [] },
    ]);
  const r = await a.loadCalendarChipsAction({ month: '2026-12', league: 'LCK', teamIds: [1, 2] });
  assert.deepEqual(r, {
    '2026-12-07': [{ blue: 'T1', red: 'GEN' }, { blue: 'DK', red: 'KT' }],
    '2026-12-08': [],
  });
  assert.deepEqual(harness.calls, [
    {
      name: 'fetchScheduleCalendar',
      args: [{ month: '2026-12', leagues: ['LCK'], teamIds: [1, 2], utcOffset: 345 }, { revalidate: 60 }],
    },
  ]);
});

test('캘린더 칩: teamIds 는 양의 안전한 정수만 30개까지, 배열이 아니면 빈 배열', async () => {
  const a = await load();
  harness.impl.fetchScheduleCalendar = () => okOf([]);
  const ids = [0, -1, 1.5, '3', 7, ...Array.from({ length: 40 }, (_, i) => i + 10)];
  await a.loadCalendarChipsAction({ month: '2026-12', league: 'LCK', teamIds: ids });
  const sent = (harness.calls[0]?.args[0] as { teamIds: number[] }).teamIds;
  assert.equal(sent.length, 30);
  assert.deepEqual(sent.slice(0, 3), [7, 10, 11]);
  await a.loadCalendarChipsAction({ month: '2026-12', league: 'LCK', teamIds: 'x' });
  assert.deepEqual((harness.calls[1]?.args[0] as { teamIds: number[] }).teamIds, []);
});

test('캘린더 칩: 잘못된 입력·실패는 null', async () => {
  const a = await load();
  for (const v of [null, 'x', { month: '2026-13', league: 'LCK' }, { month: '2026-12', league: 'L K' }, { month: '2026-12' }, { league: 'LCK' }]) {
    assert.equal(await a.loadCalendarChipsAction(v), null);
  }
  assert.equal(harness.calls.length, 0);
  harness.impl.fetchScheduleCalendar = () => failOf('server', 500);
  assert.equal(await a.loadCalendarChipsAction({ month: '2026-12', league: 'LCK' }), null);
});

test('구독 경기 id: 로그인이면 토큰·no-store 로 받고, 실패·비로그인은 null', async () => {
  const a = await load();
  harness.impl.fetchSubscribedMatchIds = () => okOf(['1', '2']);
  assert.deepEqual(await a.loadAlarmIdsAction(), ['1', '2']);
  assert.deepEqual(harness.calls, [{ name: 'fetchSubscribedMatchIds', args: [{ token: 'tok', cache: 'no-store' }] }]);
  harness.impl.fetchSubscribedMatchIds = () => failOf('network');
  assert.equal(await a.loadAlarmIdsAction(), null);
  harness.calls.length = 0;
  resetHarness(null);
  assert.equal(await a.loadAlarmIdsAction(), null);
  assert.equal(harness.calls.length, 0);
});
