import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness(['fetchChampionPick', 'fetchGameRatings', 'fetchLiveEvents', 'fetchMatchGames', 'fetchMatchInfo']);

const load = () => import('./actions');
const NS = { cache: 'no-store' };

beforeEach(() => resetHarness());

const names = () => harness.calls.map((c) => c.name);

test('세트 로드: 끝난 세트는 세 응답을 모두 받고 평점에 토큰을 싣는다', async () => {
  const a = await load();
  harness.impl.fetchChampionPick = () => okOf('P');
  harness.impl.fetchLiveEvents = () => okOf('E');
  harness.impl.fetchGameRatings = () => okOf('R');
  assert.deepEqual(await a.loadSetAction('12', true), { pick: 'P', events: 'E', ratings: 'R' });
  assert.deepEqual(harness.calls, [
    { name: 'fetchChampionPick', args: ['12', NS] },
    { name: 'fetchLiveEvents', args: ['12', NS] },
    { name: 'fetchGameRatings', args: ['12', { token: 'tok', cache: 'no-store' }] },
  ]);
});

test('세트 로드: 비로그인이면 평점도 토큰 없이 받는다', async () => {
  const a = await load();
  resetHarness(null);
  harness.impl.fetchChampionPick = () => okOf('P');
  harness.impl.fetchLiveEvents = () => okOf('E');
  harness.impl.fetchGameRatings = () => okOf('R');
  await a.loadSetAction('12', true);
  assert.deepEqual(harness.calls[2], { name: 'fetchGameRatings', args: ['12', NS] });
});

test('세트 로드: 끝나지 않은 세트는 평점을 요청하지 않는다', async () => {
  const a = await load();
  harness.impl.fetchChampionPick = () => okOf('P');
  harness.impl.fetchLiveEvents = () => okOf('E');
  assert.deepEqual(await a.loadSetAction('12', false), { pick: 'P', events: 'E', ratings: null });
  assert.deepEqual(names(), ['fetchChampionPick', 'fetchLiveEvents']);
});

test('세트 로드: 실패한 응답만 null 이다', async () => {
  const a = await load();
  harness.impl.fetchChampionPick = () => failOf('server', 500);
  harness.impl.fetchLiveEvents = () => okOf('E');
  harness.impl.fetchGameRatings = () => failOf('network');
  assert.deepEqual(await a.loadSetAction('12', true), { pick: null, events: 'E', ratings: null });
});

test('세트 로드: 숫자가 아닌 gameId 는 네트워크 없이 전부 null', async () => {
  const a = await load();
  for (const id of ['', 'abc', '1a', '-1', '1.5', ' 1', '1 ', '../1']) {
    assert.deepEqual(await a.loadSetAction(id, true), { pick: null, events: null, ratings: null }, id);
  }
  assert.deepEqual(await a.loadSetAction(5 as unknown as string, true), { pick: null, events: null, ratings: null });
  assert.equal(harness.calls.length, 0);
});

test('폴링: 픽·이벤트만 받고 평점은 받지 않는다', async () => {
  const a = await load();
  harness.impl.fetchChampionPick = () => okOf('P');
  harness.impl.fetchLiveEvents = () => failOf('server', 500);
  assert.deepEqual(await a.pollSetAction('3'), { pick: 'P', events: null });
  assert.deepEqual(harness.calls, [
    { name: 'fetchChampionPick', args: ['3', NS] },
    { name: 'fetchLiveEvents', args: ['3', NS] },
  ]);
});

test('폴링: 잘못된 id 는 호출하지 않는다', async () => {
  const a = await load();
  assert.deepEqual(await a.pollSetAction('x'), { pick: null, events: null });
  assert.equal(harness.calls.length, 0);
});

test('경기 새로고침: 경기 정보가 있으면 그것을 쓴다', async () => {
  const a = await load();
  harness.impl.fetchMatchInfo = () => okOf('M');
  harness.impl.fetchMatchGames = () => okOf({ match: 'M2', games: ['g1'] });
  assert.deepEqual(await a.refreshMatchAction('9'), { match: 'M', games: ['g1'] });
  assert.deepEqual(harness.calls, [
    { name: 'fetchMatchInfo', args: ['9', NS] },
    { name: 'fetchMatchGames', args: ['9', NS] },
  ]);
});

test('경기 새로고침: 정보가 실패하면 세트 응답의 match 로 대신한다', async () => {
  const a = await load();
  harness.impl.fetchMatchInfo = () => failOf('server', 500);
  harness.impl.fetchMatchGames = () => okOf({ match: 'M2', games: ['g1'] });
  assert.deepEqual(await a.refreshMatchAction('9'), { match: 'M2', games: ['g1'] });
});

test('경기 새로고침: 둘 다 실패하면 null, 세트만 실패하면 games 만 null', async () => {
  const a = await load();
  harness.impl.fetchMatchInfo = () => failOf('server', 500);
  harness.impl.fetchMatchGames = () => failOf('network');
  assert.deepEqual(await a.refreshMatchAction('9'), { match: null, games: null });
  harness.impl.fetchMatchInfo = () => okOf('M');
  assert.deepEqual(await a.refreshMatchAction('9'), { match: 'M', games: null });
});

test('경기 새로고침: 잘못된 id 는 호출하지 않는다', async () => {
  const a = await load();
  assert.deepEqual(await a.refreshMatchAction('9x'), { match: null, games: null });
  assert.equal(harness.calls.length, 0);
});
