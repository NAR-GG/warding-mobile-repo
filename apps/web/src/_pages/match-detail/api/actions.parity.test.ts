import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness(['fetchChampionPick', 'fetchGameRatings', 'fetchLiveEvents', 'fetchMatchGames', 'fetchMatchInfo']);

const load = () => import('./actions');

beforeEach(() => resetHarness());

const names = () => harness.calls.map((c) => c.name);
const ratingsOf = (gameId: string) => ({ gameId, rateable: true, teams: [], players: [] });

function serveAll() {
  harness.impl.fetchChampionPick = () => okOf('P');
  harness.impl.fetchLiveEvents = () => okOf('E');
  harness.impl.fetchGameRatings = (id) => okOf(ratingsOf(String(id)));
}

test('Dart match_detail_rating_test load — 현재 세트 gameId 로 평점을 받아 채운다', async () => {
  const a = await load();
  serveAll();
  const r = await a.loadSetAction('2', true);
  assert.equal((r.ratings as unknown as { gameId: string }).gameId, '2');
  assert.deepEqual(
    harness.calls.filter((c) => c.name === 'fetchGameRatings').map((c) => c.args[0]),
    ['2'],
  );
});

test('Dart match_detail_rating_test reloadRatings — 같은 세트를 다시 받으면 평점도 다시 요청한다', async () => {
  const a = await load();
  serveAll();
  await a.loadSetAction('1', true);
  const r = await a.loadSetAction('1', true);
  assert.equal((r.ratings as unknown as { gameId: string }).gameId, '1');
  assert.equal(names().filter((n) => n === 'fetchGameRatings').length, 2);
});

test('Dart match_detail_rating_test selectSet — 다른 세트로 전환하면 새 gameId 로 받는다', async () => {
  const a = await load();
  serveAll();
  await a.loadSetAction('2', true);
  const r = await a.loadSetAction('1', true);
  assert.equal((r.ratings as unknown as { gameId: string }).gameId, '1');
});

test('Dart match_detail_rating_test — 평점 로드 실패면 ratings 가 null', async () => {
  const a = await load();
  serveAll();
  harness.impl.fetchGameRatings = () => failOf('server', 500);
  const r = await a.loadSetAction('1', true);
  assert.equal(r.ratings, null);
});

test('Dart match_detail_rating_test — 끝나지 않은 세트는 평점을 요청하지 않는다(ensureRatingsLoaded)', async () => {
  const a = await load();
  serveAll();
  await a.loadSetAction('1', false);
  assert.equal(names().includes('fetchGameRatings'), false);
});

test('Dart match_detail_refresh_test 스코어 — 이미 값이 있어도 새로고침은 경기 정보를 다시 받는다', async () => {
  const a = await load();
  harness.impl.fetchMatchInfo = () => okOf({ score: 2 });
  harness.impl.fetchMatchGames = () => okOf({ match: { score: 1 }, games: [] });
  const r = await a.refreshMatchAction('1');
  assert.deepEqual(r.match, { score: 2 });
});

test('Dart match_detail_refresh_test — 경기 정보가 null 이면 기존 값 유지(null 로 돌려줘 덮지 않는다)', async () => {
  const a = await load();
  harness.impl.fetchMatchInfo = () => failOf('server', 500);
  harness.impl.fetchMatchGames = () => failOf('server', 500);
  assert.deepEqual(await a.refreshMatchAction('1'), { match: null, games: null });
});

test('Dart match_detail_refresh_test — 조회가 실패해도 예외를 던지지 않는다', async () => {
  const a = await load();
  harness.impl.fetchMatchInfo = () => failOf('network');
  harness.impl.fetchMatchGames = () => failOf('network');
  harness.impl.fetchChampionPick = () => failOf('network');
  harness.impl.fetchLiveEvents = () => failOf('network');
  await assert.doesNotReject(a.refreshMatchAction('1'));
  await assert.doesNotReject(a.loadSetAction('1', false));
});
