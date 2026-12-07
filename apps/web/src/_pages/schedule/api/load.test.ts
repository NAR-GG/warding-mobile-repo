import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { harness, installServerHarness, okOf, failOf, resetHarness } from '@/shared/testing';

installServerHarness(['fetchMatches']);

const load = () => import('./load');
const NS = { cache: 'no-store' };

const team = (n: string) => ({ teamName: n });
const m = (id: string, date: string, a = 'T1', b = 'GEN', leagueInfo = 'LCK') => ({
  matchId: id,
  date,
  leagueInfo,
  teamA: team(a),
  teamB: team(b),
});
const many = (prefix: string, n: number, date = '2026-12-08') =>
  Array.from({ length: n }, (_, i) => m(`${prefix}${i}`, date));
const page = (matches: unknown[], extra: Record<string, unknown> = {}) => ({
  matches,
  nextCursor: null,
  hasNext: false,
  prevCursor: null,
  hasPrev: false,
  ...extra,
});
const ids = (c: { matches: unknown[] }) => (c.matches as { matchId: string }[]).map((x) => x.matchId);

const params = (over: Record<string, unknown> = {}) => ({
  filter: { league: 'ALL', teams: [] as string[], season: 2026, sort: 1 as 0 | 1 | 2 },
  anchor: '2026-12-07',
  today: '2026-12-07',
  leagueName: null as string | null,
  ...over,
});

beforeEach(() => resetHarness());

test('진입: 기본 정렬은 around 로 한 번에 받고 utcOffset 이 없으면 싣지 않는다', async () => {
  const { loadEntry } = await load();
  harness.impl.fetchMatches = () =>
    okOf(page(many('a', 5), { nextCursor: 'n', hasNext: true, prevCursor: 'p', hasPrev: true }));
  const r = await loadEntry(params() as never);
  assert.deepEqual(harness.calls, [
    { name: 'fetchMatches', args: [{ league: 'ALL', size: 50, seasonYear: 2026, around: '2026-12-07' }, NS] },
  ]);
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.deepEqual(r.chunk, {
      matches: many('a', 5),
      nextCursor: 'n',
      hasFuture: true,
      prevCursor: 'p',
      hasPast: true,
    });
  }
});

test('진입: utcOffset 이 0 이어도 요청에 싣는다', async () => {
  const { loadEntry } = await load();
  harness.impl.fetchMatches = () => okOf(page(many('a', 5)));
  await loadEntry(params({ utcOffset: 0 }) as never);
  assert.equal((harness.calls[0]?.args[0] as { utcOffset: number }).utcOffset, 0);
});

test('진입: 오늘 이후(sort 2)는 from 으로 받고 과거 방향은 없다', async () => {
  const { loadEntry } = await load();
  harness.impl.fetchMatches = () =>
    okOf(page(many('a', 5), { prevCursor: 'p', hasPrev: true, nextCursor: 'n', hasNext: true }));
  const r = await loadEntry(params({ filter: { league: 'ALL', teams: [], season: 2026, sort: 2 } }) as never);
  assert.deepEqual(harness.calls[0]?.args[0], { league: 'ALL', size: 50, seasonYear: 2026, from: '2026-12-07' });
  assert.equal(r.ok && r.chunk.hasPast, false);
  assert.equal(r.ok && r.chunk.hasFuture, true);
});

test('진입: 커서가 null 이면 hasNext 가 true 여도 더 없다고 본다', async () => {
  const { loadEntry } = await load();
  harness.impl.fetchMatches = () => okOf(page(many('a', 5), { hasNext: true, nextCursor: null, hasPrev: true, prevCursor: null }));
  const r = await loadEntry(params() as never);
  assert.equal(r.ok && r.chunk.hasFuture, false);
  assert.equal(r.ok && r.chunk.hasPast, false);
});

test('진입: 진입 요청이 실패하면 ok:false', async () => {
  const { loadEntry } = await load();
  harness.impl.fetchMatches = () => failOf('server', 500);
  assert.deepEqual(await loadEntry(params() as never), { ok: false });
});

test('진입: 5개 미만이면 오래된 순(1)은 미래 방향으로 더 받아 뒤에 붙인다', async () => {
  const { loadEntry } = await load();
  const responses = [
    page(many('e', 2), { nextCursor: 'n1', hasNext: true, prevCursor: 'p1', hasPrev: true }),
    page(many('f', 3), { nextCursor: null, hasNext: false }),
  ];
  harness.impl.fetchMatches = () => okOf(responses.shift());
  const r = await loadEntry(params() as never);
  assert.equal(harness.calls.length, 2);
  assert.deepEqual(harness.calls[1]?.args[0], {
    league: 'ALL',
    size: 50,
    seasonYear: 2026,
    cursor: 'n1',
    from: '2026-12-07',
  });
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.deepEqual(ids(r.chunk), ['e0', 'e1', 'f0', 'f1', 'f2']);
    assert.equal(r.chunk.hasFuture, false);
    assert.equal(r.chunk.nextCursor, null);
    assert.equal(r.chunk.prevCursor, 'p1');
    assert.equal(r.chunk.hasPast, true);
  }
});

test('진입: 5개 미만이면 최근순(0)은 과거 방향으로 더 받아 앞에 붙인다', async () => {
  const { loadEntry } = await load();
  const responses = [
    page(many('e', 2), { nextCursor: 'n1', hasNext: true, prevCursor: 'p1', hasPrev: true }),
    page(many('f', 5), { prevCursor: 'p0', hasPrev: true }),
  ];
  harness.impl.fetchMatches = () => okOf(responses.shift());
  const r = await loadEntry(params({ filter: { league: 'ALL', teams: [], season: 2026, sort: 0 } }) as never);
  assert.deepEqual(harness.calls[1]?.args[0], { league: 'ALL', size: 50, seasonYear: 2026, before: 'p1' });
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.deepEqual(ids(r.chunk), ['f0', 'f1', 'f2', 'f3', 'f4', 'e0', 'e1']);
    assert.equal(r.chunk.prevCursor, 'p0');
    assert.equal(r.chunk.hasPast, true);
    assert.equal(r.chunk.nextCursor, 'n1');
    assert.equal(r.chunk.hasFuture, true);
  }
});

test('진입: 부족해도 그 방향이 끝이면 더 받지 않는다', async () => {
  const { loadEntry } = await load();
  harness.impl.fetchMatches = () => okOf(page(many('e', 2), { prevCursor: 'p1', hasPrev: true }));
  const r = await loadEntry(params() as never);
  assert.equal(harness.calls.length, 1);
  assert.equal(r.ok && r.chunk.matches.length, 2);
});

test('진입: 추가 요청이 실패하면 처음 받은 것만 돌려준다', async () => {
  const { loadEntry } = await load();
  const responses = [okOf(page(many('e', 2), { nextCursor: 'n1', hasNext: true })), failOf('network')];
  harness.impl.fetchMatches = () => responses.shift();
  const r = await loadEntry(params() as never);
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.deepEqual(ids(r.chunk), ['e0', 'e1']);
    assert.equal(r.chunk.nextCursor, 'n1');
    assert.equal(r.chunk.hasFuture, true);
  }
});

test('진입: 팀 필터는 클라이언트에서 이름으로 거른다', async () => {
  const { loadEntry } = await load();
  harness.impl.fetchMatches = () =>
    okOf(page([m('1', '2026-12-08', 'T1', 'GEN'), m('2', '2026-12-08', 'DK', 'KT'), ...many('z', 5).map((x) => ({ ...x, teamA: team('T1') }))]));
  const r = await loadEntry(params({ filter: { league: 'LCK', teams: ['T1'], season: 2026, sort: 1 } }) as never);
  assert.equal(r.ok && ids(r.chunk).includes('2'), false);
  assert.equal(r.ok && ids(r.chunk).includes('1'), true);
});

test('이어 받기(미래): 5개 이상 모이면 멈추고 커서를 갱신한다', async () => {
  const { extendChunk } = await load();
  const responses = [
    page(many('a', 2), { nextCursor: 'n2', hasNext: true }),
    page(many('b', 3), { nextCursor: 'n3', hasNext: true }),
    page(many('c', 9)),
  ];
  harness.impl.fetchMatches = () => okOf(responses.shift());
  const r = await extendChunk(params() as never, { dir: 'future', nextCursor: 'n1', prevCursor: null });
  assert.equal(harness.calls.length, 2);
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.deepEqual(ids(r.chunk), ['a0', 'a1', 'b0', 'b1', 'b2']);
    assert.equal(r.chunk.nextCursor, 'n3');
    assert.equal(r.chunk.hasFuture, true);
    assert.equal(r.chunk.prevCursor, null);
    assert.equal(r.chunk.hasPast, false);
  }
});

test('이어 받기: 최대 5번까지만 받는다', async () => {
  const { extendChunk } = await load();
  harness.impl.fetchMatches = () => okOf(page(many('a', 1), { nextCursor: 'n', hasNext: true }));
  const r = await extendChunk(params() as never, { dir: 'future', nextCursor: 'n', prevCursor: null });
  assert.equal(harness.calls.length, 5);
  assert.equal(r.ok && r.chunk.matches.length, 5);
});

test('이어 받기: 커서가 null 이면 요청 없이 빈 청크', async () => {
  const { extendChunk } = await load();
  const r = await extendChunk(params() as never, { dir: 'future', nextCursor: null, prevCursor: 'p' });
  assert.equal(harness.calls.length, 0);
  assert.deepEqual(r, { ok: true, chunk: { matches: [], nextCursor: null, hasFuture: false, prevCursor: 'p', hasPast: false } });
});

test('이어 받기(과거): 받은 것을 앞에 붙이고 before 커서를 쓴다', async () => {
  const { extendChunk } = await load();
  const responses = [
    page(many('a', 2), { prevCursor: 'p2', hasPrev: true }),
    page(many('b', 3), { prevCursor: null, hasPrev: false }),
  ];
  harness.impl.fetchMatches = () => okOf(responses.shift());
  const r = await extendChunk(params() as never, { dir: 'past', nextCursor: null, prevCursor: 'p1' });
  assert.deepEqual(harness.calls.map((c) => (c.args[0] as { before: string }).before), ['p1', 'p2']);
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.deepEqual(ids(r.chunk), ['b0', 'b1', 'b2', 'a0', 'a1']);
    assert.equal(r.chunk.hasPast, false);
    assert.equal(r.chunk.prevCursor, null);
  }
});

test('이어 받기: 첫 시도가 실패하면 ok:false, 두 번째에서 실패하면 모은 것을 돌려준다', async () => {
  const { extendChunk } = await load();
  harness.impl.fetchMatches = () => failOf('server', 500);
  assert.deepEqual(await extendChunk(params() as never, { dir: 'future', nextCursor: 'n', prevCursor: null }), { ok: false });
  const responses = [okOf(page(many('a', 2), { nextCursor: 'n2', hasNext: true })), failOf('network')];
  harness.impl.fetchMatches = () => responses.shift();
  const r = await extendChunk(params() as never, { dir: 'future', nextCursor: 'n', prevCursor: null });
  assert.equal(r.ok, true);
  assert.equal(r.ok && r.chunk.matches.length, 2);
  assert.equal(r.ok && r.chunk.nextCursor, 'n2');
});

test('이어 받기: 오늘 이후(2)는 오늘 이전 경기를 뺀다', async () => {
  const { extendChunk } = await load();
  harness.impl.fetchMatches = () =>
    okOf(page([m('old', '2026-12-06'), m('today', '2026-12-07'), ...many('x', 5)]));
  const r = await extendChunk(params({ filter: { league: 'ALL', teams: [], season: 2026, sort: 2 } }) as never, {
    dir: 'future',
    nextCursor: 'n',
    prevCursor: null,
  });
  assert.equal(r.ok && ids(r.chunk).includes('old'), false);
  assert.equal(r.ok && ids(r.chunk).includes('today'), true);
});
