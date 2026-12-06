// tier.ts 경계 — 대표 계정 선택·LP 파싱.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { PlayerSoloAccount } from 'warding-api';

import { mainAccount, parseTier, summarizeTier } from './tier';

const a = (riotId: string, tier: string | null, live: boolean) => ({ riotId, tier, live }) as unknown as PlayerSoloAccount;

test('mainAccount: 솔랭 중이며 티어 있는 계정 > 티어 있는 첫 계정 > null (빈 문자열 티어는 없는 것)', () => {
  const list = [a('x', '', true), a('y', 'Gold 1LP', false), a('z', 'Master 10LP', true), a('w', null, true)];
  assert.equal(mainAccount(list)?.riotId, 'z');
  assert.equal(mainAccount([a('x', '', true), a('y', 'Gold 1LP', false)])?.riotId, 'y');
  assert.equal(mainAccount([a('x', '', true), a('y', null, false)]), null);
  assert.equal(mainAccount([a('x', null, true)]), null);
  assert.equal(mainAccount([]), null);
});

test('parseTier: 이름·LP 분리, 쉼표 천 단위, 대소문자·공백, 비어 있으면 둘 다 null', () => {
  assert.deepEqual(parseTier('Master 75LP'), { name: 'Master', lp: 75 });
  assert.deepEqual(parseTier('  Challenger   1,234 lp  '), { name: 'Challenger', lp: 1234 });
  assert.deepEqual(parseTier('Gold 4'), { name: 'Gold 4', lp: null });
  assert.deepEqual(parseTier('75LP'), { name: null, lp: 75 });
  assert.deepEqual(parseTier('   '), { name: null, lp: null });
  assert.deepEqual(parseTier(''), { name: null, lp: null });
  assert.deepEqual(parseTier(null), { name: null, lp: null });
  assert.deepEqual(parseTier('Diamond 2 25LP'), { name: 'Diamond 2', lp: 25 });
  assert.deepEqual(parseTier('Iron IV LP'), { name: 'Iron IV LP', lp: null });
});

test('summarizeTier: 계정·최근이 없으면 0·빈 값, 점은 10개까지', () => {
  assert.deepEqual(summarizeTier([], undefined), { asset: null, name: null, lp: null, games: 0, wins: 0, losses: 0, dots: [] });
  const s = summarizeTier([a('x', 'Master 75LP', true)], { games: 12, wins: 7, losses: 5, results: Array.from({ length: 12 }, (_, i) => i % 2 === 0) } as never);
  assert.equal(s.asset, 'master');
  assert.equal(s.lp, 75);
  assert.equal(s.dots.length, 10);
  assert.equal(s.games, 12);
});
