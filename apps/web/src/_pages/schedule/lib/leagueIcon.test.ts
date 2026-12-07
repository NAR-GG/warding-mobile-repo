import test from 'node:test';
import assert from 'node:assert/strict';

import { leagueIconSrc } from './leagueIcon';

test('13개 리그가 각자 아이콘 경로를 갖는다', () => {
  const expected: Record<string, string> = {
    LCK: '/icons/leagues/lck.svg',
    LCP: '/icons/leagues/lcp.svg',
    LEC: '/icons/leagues/lec.svg',
    LPL: '/icons/leagues/lpl.svg',
    CBLOL: '/icons/leagues/cblol.svg',
    LCS: '/icons/leagues/lcs.png',
    WORLDS: '/icons/leagues/worlds.png',
    MSI: '/icons/leagues/msi.png',
    EWC: '/icons/leagues/ewc.svg',
    KESPA: '/icons/leagues/kespa.svg',
    FIRST_STAND: '/icons/leagues/first-stand.svg',
    ASIAN_GAMES: '/icons/leagues/asian-games.svg',
    DEMACIA_CUP: '/icons/leagues/demacia-cup.svg',
  };
  for (const [name, path] of Object.entries(expected)) assert.equal(leagueIconSrc(name), path, name);
  assert.equal(Object.keys(expected).length, 13);
});

test('대소문자·앞뒤 공백을 무시한다', () => {
  assert.equal(leagueIconSrc('  lck '), '/icons/leagues/lck.svg');
  assert.equal(leagueIconSrc('Worlds'), '/icons/leagues/worlds.png');
});

test('모르는 리그와 빈 문자열은 null', () => {
  assert.equal(leagueIconSrc(''), null);
  assert.equal(leagueIconSrc('ALL'), null);
  assert.equal(leagueIconSrc('first stand'), null);
});
