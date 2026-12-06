// 선수 매퍼 회귀 테스트 — `tsx --test` 로 돈다.
//
// fixture 는 실제 서버 응답이다(2026-11-23, 선수 339, 비회원 조회). 타입 체크는
// 런타임 응답을 보지 않으므로 이쪽이 실제 형식을 지킨다.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

import { serverDate } from '../json';
import {
  toPlayerDetail,
  toPlayerSoloRank,
} from './mappers';

const here = dirname(fileURLToPath(import.meta.url));
const fx = (name: string) =>
  JSON.parse(readFileSync(join(here, 'fixtures', `${name}.json`), 'utf8'));

test('상세: 실제 응답을 옮긴다', () => {
  const d = toPlayerDetail(fx('player-detail'));
  assert.equal(d.playerId, 339);
  assert.ok(d.playerName.length > 0);
  assert.equal(typeof d.subscribed, 'boolean');
  assert.equal(d.live, null);
  assert.ok(d.lastGame !== null);
  assert.equal(typeof d.lastGame?.win, 'boolean');
  assert.ok(d.lastGame?.endedAt instanceof Date);
  assert.equal(typeof d.stats.subscriberCount, 'number');
});

test('상세: 알림 기본값은 시작 켜짐·종료 꺼짐 (Dart 와 같다)', () => {
  const d = toPlayerDetail({});
  assert.equal(d.startEnabled, true);
  assert.equal(d.endEnabled, false);
  assert.equal(d.subscribed, false);
  assert.equal(d.nextMatch, null);
});

test('솔랭: 계정·최근·챔피언·게임', () => {
  const s = toPlayerSoloRank(fx('player-solo-rank'));
  assert.ok(s.accounts.length > 0);
  assert.equal(typeof s.accounts[0]!.live, 'boolean');
  assert.equal(s.recent.games, s.recent.wins + s.recent.losses);
  assert.ok(s.recent.results.every((r) => typeof r === 'boolean'));
  assert.ok(s.champions.length > 0);
  assert.ok(s.games[0]!.endedAt instanceof Date);
  assert.deepEqual(s.metPlayers, []);
});

test('serverDate: offset 이 없으면 KST 로 읽는다', () => {
  assert.equal(serverDate('2026-11-12T04:24:10')?.toISOString(), '2026-11-11T19:24:10.000Z');
  assert.equal(serverDate('2026-11-12T04:24:10+09:00')?.toISOString(), '2026-11-11T19:24:10.000Z');
  assert.equal(serverDate('2026-11-07T01:06:38Z')?.toISOString(), '2026-11-07T01:06:38.000Z');
  assert.equal(serverDate(''), null);
  assert.equal(serverDate('nope'), null);
});

test('필드가 비어도 터지지 않는다', () => {
  assert.doesNotThrow(() => {
    toPlayerSoloRank({});
  });
});

test('상세: 빈 객체는 전부 기본값', () => {
  assert.deepEqual(toPlayerDetail({}), {
    playerId: 0,
    playerName: '',
    playerImageUrl: null,
    role: '',
    teamCode: '',
    teamName: '',
    teamImageUrl: null,
    subscribed: false,
    startEnabled: true,
    endEnabled: false,
    live: null,
    lastGame: null,
    nextMatch: null,
    stats: { subscriberCount: 0, cheers7d: 0 },
  });
});

test('상세: 중첩 객체(live·lastGame·nextMatch·stats)를 모두 채워 옮긴다', () => {
  const d = toPlayerDetail({
    playerId: 1,
    playerName: 'n',
    playerImageUrl: 'pi',
    role: 'MID',
    teamCode: 'T1',
    teamName: 'T1n',
    teamImageUrl: 'ti',
    subscribed: true,
    startEnabled: false,
    endEnabled: true,
    live: { championName: 'Ahri', championImageUrl: 'ci', startedAt: '2026-12-07T09:00:00', platform: 'KR', cheerTotal: 5, cheerMine: 2 },
    lastGame: { championName: 'Zed', championImageUrl: 'zi', win: true, kills: 1, deaths: 2, assists: 3, durationSeconds: 1800, endedAt: '2026-12-07T10:00:00Z' },
    nextMatch: {
      matchId: 99,
      leagueName: 'LCK',
      stage: 'R1',
      scheduledAt: '2026-12-08T18:00:00',
      bestOf: 3,
      team: { teamCode: 'A', teamName: 'An', teamImageUrl: 'ai', wins: 4, losses: 1 },
      opponent: { teamCode: 'B', teamName: 'Bn', wins: 2 },
      stakeLabel: 'final',
    },
    stats: { subscriberCount: 10, cheers7d: 7 },
  });
  assert.equal(d.subscribed, true);
  assert.equal(d.startEnabled, false);
  assert.equal(d.endEnabled, true);
  assert.deepEqual(d.live, {
    championName: 'Ahri',
    championImageUrl: 'ci',
    startedAt: new Date('2026-12-07T00:00:00Z'),
    platform: 'KR',
    cheerTotal: 5,
    cheerMine: 2,
  });
  assert.deepEqual(d.lastGame, {
    championName: 'Zed',
    championImageUrl: 'zi',
    win: true,
    kills: 1,
    deaths: 2,
    assists: 3,
    durationSeconds: 1800,
    endedAt: new Date('2026-12-07T10:00:00Z'),
  });
  assert.deepEqual(d.nextMatch, {
    matchId: '99',
    leagueName: 'LCK',
    stage: 'R1',
    scheduledAt: new Date('2026-12-08T09:00:00Z'),
    bestOf: 3,
    team: { teamCode: 'A', teamName: 'An', teamImageUrl: 'ai', wins: 4, losses: 1 },
    opponent: { teamCode: 'B', teamName: 'Bn', teamImageUrl: null, wins: 2, losses: 0 },
    stakeLabel: 'final',
  });
  assert.deepEqual(d.stats, { subscriberCount: 10, cheers7d: 7 });
});

test('상세: 빈 live·lastGame·nextMatch 객체는 기본값으로 채운 객체가 된다(null 아님)', () => {
  const d = toPlayerDetail({ live: {}, lastGame: {}, nextMatch: {} });
  assert.deepEqual(d.live, { championName: '', championImageUrl: null, startedAt: null, platform: null, cheerTotal: 0, cheerMine: 0 });
  assert.deepEqual(d.lastGame, {
    championName: '',
    championImageUrl: null,
    win: false,
    kills: 0,
    deaths: 0,
    assists: 0,
    durationSeconds: 0,
    endedAt: null,
  });
  assert.deepEqual(d.nextMatch, {
    matchId: '',
    leagueName: '',
    stage: '',
    scheduledAt: null,
    bestOf: 0,
    team: { teamCode: '', teamName: '', teamImageUrl: null, wins: 0, losses: 0 },
    opponent: { teamCode: '', teamName: '', teamImageUrl: null, wins: 0, losses: 0 },
    stakeLabel: null,
  });
  // 배열·원시값은 객체가 아니므로 null
  const n = toPlayerDetail({ live: [], lastGame: 'x', nextMatch: 3 });
  assert.equal(n.live, null);
  assert.equal(n.lastGame, null);
  assert.equal(n.nextMatch, null);
  // matchId 가 null 이면 빈 문자열("null" 아님)
  assert.equal(toPlayerDetail({ nextMatch: { matchId: null } }).nextMatch?.matchId, '');
});

test('솔랭: 빈 객체는 전부 기본값', () => {
  assert.deepEqual(toPlayerSoloRank({}), {
    accounts: [],
    recent: {
      games: 0,
      wins: 0,
      losses: 0,
      avgKills: 0,
      avgDeaths: 0,
      avgAssists: 0,
      kda: 0,
      gamesPerDay: 0,
      avgDurationSeconds: 0,
      results: [],
    },
    champions: [],
    games: [],
    metPlayers: [],
  });
});

test('솔랭: 모든 하위 목록을 채워 옮긴다', () => {
  const r = toPlayerSoloRank({
    accounts: [{ region: 'KR', riotId: 'a#1', tier: 'C', live: true }, { riotId: 'b' }],
    recent: { games: 10, wins: 6, losses: 4, avgKills: 1.5, avgDeaths: 2.5, avgAssists: 3.5, kda: 2.2, gamesPerDay: 0.5, avgDurationSeconds: 1700, results: [true, false, 'x', 1] },
    champions: [{ championName: 'Ahri', championImageUrl: 'ci', games: 3, wins: 2, kda: 4.5 }, {}],
    games: [
      { gameId: 77, championName: 'Zed', championImageUrl: 'zi', win: true, kills: 1, deaths: 2, assists: 3, durationSeconds: 1500, endedAt: '2026-12-07T09:00:00', cheerTotal: 4 },
      {},
    ],
    metPlayers: [
      { playerId: 3, playerName: 'm', playerImageUrl: 'mi', teamCode: 'T1', teamImageUrl: 'ti', sameTeamGames: 1, sameTeamWins: 2, opponentGames: 3, opponentWins: 4, opponentLosses: 5, lastMetAt: '2026-12-07T09:00:00Z' },
      {},
    ],
  });
  assert.deepEqual(r.accounts, [
    { region: 'KR', riotId: 'a#1', tier: 'C', live: true },
    { region: '', riotId: 'b', tier: null, live: false },
  ]);
  assert.deepEqual(r.recent.results, [true, false, false, false]);
  assert.deepEqual(r.recent, {
    games: 10,
    wins: 6,
    losses: 4,
    avgKills: 1.5,
    avgDeaths: 2.5,
    avgAssists: 3.5,
    kda: 2.2,
    gamesPerDay: 0.5,
    avgDurationSeconds: 1700,
    results: [true, false, false, false],
  });
  assert.deepEqual(r.champions, [
    { championName: 'Ahri', championImageUrl: 'ci', games: 3, wins: 2, kda: 4.5 },
    { championName: '', championImageUrl: null, games: 0, wins: 0, kda: 0 },
  ]);
  assert.deepEqual(r.games[0], {
    gameId: '77',
    championName: 'Zed',
    championImageUrl: 'zi',
    win: true,
    kills: 1,
    deaths: 2,
    assists: 3,
    durationSeconds: 1500,
    endedAt: new Date('2026-12-07T00:00:00Z'),
    cheerTotal: 4,
  });
  assert.deepEqual(r.games[1], {
    gameId: '',
    championName: '',
    championImageUrl: null,
    win: false,
    kills: 0,
    deaths: 0,
    assists: 0,
    durationSeconds: 0,
    endedAt: null,
    cheerTotal: 0,
  });
  assert.deepEqual(r.metPlayers[0], {
    playerId: 3,
    playerName: 'm',
    playerImageUrl: 'mi',
    teamCode: 'T1',
    teamImageUrl: 'ti',
    sameTeamGames: 1,
    sameTeamWins: 2,
    opponentGames: 3,
    opponentWins: 4,
    opponentLosses: 5,
    lastMetAt: new Date('2026-12-07T09:00:00Z'),
  });
  assert.deepEqual(r.metPlayers[1], {
    playerId: 0,
    playerName: '',
    playerImageUrl: null,
    teamCode: null,
    teamImageUrl: null,
    sameTeamGames: 0,
    sameTeamWins: 0,
    opponentGames: 0,
    opponentWins: 0,
    opponentLosses: 0,
    lastMetAt: null,
  });
});
