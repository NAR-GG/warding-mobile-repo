import test from 'node:test';
import assert from 'node:assert/strict';
import type { PlayerSoloAccount } from 'warding-api';

import { mainAccount, parseTier, summarizeTier } from './tier';

const acct = (tier: string | null, live = false): PlayerSoloAccount => ({ region: 'KR', riotId: 'a#1', tier, live });

test('parseTier — 이름과 LP 를 나눈다', () => {
  assert.deepEqual(parseTier('Master 75LP'), { name: 'Master', lp: 75 });
  assert.deepEqual(parseTier('Challenger 1,482 LP'), { name: 'Challenger', lp: 1482 });
  assert.deepEqual(parseTier('Gold'), { name: 'Gold', lp: null });
  assert.deepEqual(parseTier(null), { name: null, lp: null });
  assert.deepEqual(parseTier(''), { name: null, lp: null });
});

test('mainAccount — 솔랭 중인 계정, 없으면 티어 있는 첫 계정', () => {
  assert.equal(mainAccount([acct(null), acct('Gold 10LP'), acct('Master 5LP', true)])?.tier, 'Master 5LP');
  assert.equal(mainAccount([acct(null), acct('Gold 10LP')])?.tier, 'Gold 10LP');
  assert.equal(mainAccount([acct(null)]), null);
});

test('summarizeTier — 계정·기록이 없으면 전부 빈 값(화면이 "-")', () => {
  const s = summarizeTier([], undefined);
  assert.equal(s.name, null);
  assert.equal(s.lp, null);
  assert.equal(s.games, 0);
  assert.deepEqual(s.dots, []);
});

test('summarizeTier — 최근 10판 점은 앞 10개만', () => {
  const results = Array.from({ length: 14 }, (_, i) => i % 2 === 0);
  const s = summarizeTier([acct('Master 75LP')], {
    games: 14, wins: 7, losses: 7, avgKills: 0, avgDeaths: 0, avgAssists: 0, kda: 0, gamesPerDay: 0, avgDurationSeconds: 0, results,
  });
  assert.equal(s.dots.length, 10);
  assert.equal(s.asset, 'master');
});
