// 경기 상세 매퍼 경계 테스트 — 뮤테이션 테스트에서 살아남은 분기를 고정한다.
import assert from 'node:assert/strict';
import test from 'node:test';

import { toMatchChampionPick, toMatchGames, toMatchInfo, toMatchLiveEvents } from './mappers';

test('세트: 빈 객체는 기본값(gameId 빈 문자열·SCHEDULED)', () => {
  const { games, match } = toMatchGames({ games: [{}] }, 'm');
  assert.deepEqual(games, [
    { gameId: '', gameOrder: 0, status: 'SCHEDULED', vodUrl: null, winnerTeamCode: null, recordGameId: null },
  ]);
  assert.equal(match, null);
});

test('세트: gameId 0 은 "0", gameOrder 는 gameOrder → setNumber → order 순, 모르는 status 는 SCHEDULED', () => {
  const { games } = toMatchGames(
    {
      games: [
        { gameId: 0, gameOrder: 3, setNumber: 9, order: 9, status: 'ended', recordGameId: 0 },
        { gameId: 'b', setNumber: 2, order: 9, status: 'weird' },
        { gameId: 'c', order: 1, status: 5 },
      ],
    },
    'm',
  );
  assert.deepEqual(
    games.map((g) => [g.gameId, g.gameOrder, g.status]),
    [
      ['c', 1, 'SCHEDULED'],
      ['b', 2, 'SCHEDULED'],
      ['0', 3, 'ENDED'],
    ],
  );
  assert.equal(games[2]?.recordGameId, 0);
});

test('세트: games 가 배열이 아니면 빈 목록', () => {
  assert.deepEqual(toMatchGames({}, 'm').games, []);
  assert.deepEqual(toMatchGames(null, 'm').games, []);
  assert.deepEqual(toMatchGames('x', 'm').games, []);
});

test('세트: 팀 정보(teamA 또는 blueTeam)가 있으면 경기 정보를 함께 만든다', () => {
  const a = toMatchGames({ games: [], teamA: { teamCode: 'GEN' } }, 'mid').match;
  assert.equal(a?.matchId, 'mid');
  assert.equal(a?.teamA.teamCode, 'GEN');
  const b = toMatchGames({ games: [], blueTeam: { teamCode: 'T1' } }, 'mid').match;
  assert.equal(b?.teamA.teamCode, 'T1');
  // 본문에 matchId 가 있으면 그쪽이 이긴다(`{ matchId, ...json }` 순서).
  assert.equal(toMatchGames({ teamA: {}, matchId: 'body' }, 'arg').match?.matchId, 'body');
  // 팀 키가 둘 다 없으면 null
  assert.equal(toMatchGames({ games: [], redTeam: {} }, 'm').match, null);
});

test('경기 정보: 객체가 아니면 메시지와 함께 던진다', () => {
  assert.throws(() => toMatchInfo([]), { name: 'TypeError', message: /match/ });
});

test('챔피언 픽: 빈 객체는 전체 기본값', () => {
  const empty = {
    teamName: '',
    teamCode: null,
    teamImageUrl: null,
    picks: [],
    bans: [],
    summary: { kills: 0, deaths: 0, assists: 0, creepScore: 0, totalGoldEarned: 0 },
  };
  const z = { dragons: 0, dragonTypes: [], elders: 0, barons: 0, towers: 0, inhibitors: 0 };
  assert.deepEqual(toMatchChampionPick({}), {
    gameId: '',
    frameTimestampUtc: null,
    blueTeam: empty,
    redTeam: empty,
    objectives: { blueTeam: z, redTeam: z },
  });
  assert.throws(() => toMatchChampionPick(1), { name: 'TypeError', message: /champions/ });
});

test('챔피언 픽: 픽 하나의 모든 필드를 읽고, 빈 픽은 기본값', () => {
  const full = {
    position: 'top', championName: 'Aatrox', playerName: 'Kiin', championImageUrl: 'ci', championIconUrl: 'cc',
    level: 18, kills: 1, deaths: 2, assists: 3, creepScore: 4, totalGoldEarned: 5, killParticipation: 0.5,
    championDamageShare: 0.25, wardsPlaced: 6, wardsDestroyed: 7,
    itemImageUrls: ['a', 1, 'b'], coreItemImageUrls: ['c'], questItemImageUrl: 'q', trinketItemImageUrl: 't',
    consumableItemImageUrls: ['d'], keystoneIconUrl: 'k', subStyleIconUrl: 's',
    runes: {
      primary: { styleName: 'P', styleIconUrl: 'pi', runes: [{ name: 'r', iconUrl: 'ri', description: 'rd' }, {}] },
      sub: { styleName: 'S' },
      shards: [{ name: 'sh', iconUrl: 'si', label: 'l' }, {}],
    },
    items: {
      core: [{ name: 'n', iconUrl: 'i', description: 'd' }, {}],
      questItem: { name: 'qi' },
      trinket: null,
      consumables: [{}],
    },
  };
  const c = toMatchChampionPick({ gameId: 'g1', frameTimestampUtc: 'ts', blueTeam: { teamName: 'B', teamCode: 'BC', teamImageUrl: 'bi', picks: [full, {}], bans: [{ championName: 'Ahri', championImageUrl: 'u' }, {}], summary: { kills: 9, deaths: 8, assists: 7, creepScore: 6, totalGoldEarned: 5 } } });
  assert.equal(c.gameId, 'g1');
  assert.equal(c.frameTimestampUtc, 'ts');
  assert.deepEqual(c.blueTeam.summary, { kills: 9, deaths: 8, assists: 7, creepScore: 6, totalGoldEarned: 5 });
  assert.equal(c.blueTeam.teamName, 'B');
  assert.equal(c.blueTeam.teamCode, 'BC');
  assert.equal(c.blueTeam.teamImageUrl, 'bi');
  assert.deepEqual(c.blueTeam.bans, [{ championName: 'Ahri', championImageUrl: 'u' }, { championName: '', championImageUrl: null }]);
  const [p, e] = c.blueTeam.picks;
  assert.deepEqual(p, {
    position: 'top', championName: 'Aatrox', playerName: 'Kiin', championImageUrl: 'ci', championIconUrl: 'cc',
    level: 18, kills: 1, deaths: 2, assists: 3, creepScore: 4, totalGoldEarned: 5, killParticipation: 0.5,
    championDamageShare: 0.25, wardsPlaced: 6, wardsDestroyed: 7,
    itemImageUrls: ['a', 'b'], coreItemImageUrls: ['c'], questItemImageUrl: 'q', trinketItemImageUrl: 't',
    consumableItemImageUrls: ['d'], keystoneIconUrl: 'k', subStyleIconUrl: 's',
    runes: {
      primary: { styleName: 'P', styleIconUrl: 'pi', runes: [{ name: 'r', iconUrl: 'ri', description: 'rd' }, { name: '', iconUrl: null, description: null }] },
      sub: { styleName: 'S', styleIconUrl: null, runes: [] },
      shards: [{ name: 'sh', iconUrl: 'si', label: 'l' }, { name: '', iconUrl: null, label: null }],
    },
    items: {
      core: [{ name: 'n', iconUrl: 'i', description: 'd' }, { name: '', iconUrl: null, description: null }],
      questItem: { name: 'qi', iconUrl: null, description: null },
      trinket: null,
      consumables: [{ name: '', iconUrl: null, description: null }],
    },
  });
  assert.deepEqual(e, {
    position: '', championName: '', playerName: '', championImageUrl: null, championIconUrl: null,
    level: 0, kills: 0, deaths: 0, assists: 0, creepScore: 0, totalGoldEarned: 0, killParticipation: 0,
    championDamageShare: 0, wardsPlaced: 0, wardsDestroyed: 0,
    itemImageUrls: [], coreItemImageUrls: [], questItemImageUrl: null, trinketItemImageUrl: null,
    consumableItemImageUrls: [], keystoneIconUrl: null, subStyleIconUrl: null, runes: null, items: null,
  });
});

test('챔피언 픽: 문자열 배열이 아닌 값은 빈 배열, 오브젝트 수치는 팀별로 읽는다', () => {
  const c = toMatchChampionPick({
    blueTeam: { picks: [{ itemImageUrls: 'x', coreItemImageUrls: { a: 1 } }] },
    objectives: {
      blueTeam: { dragons: 1, dragonTypes: ['fire', 2], elders: 2, barons: 3, towers: 4, inhibitors: 5 },
      redTeam: { dragons: 6 },
    },
  });
  assert.deepEqual(c.blueTeam.picks[0]?.itemImageUrls, []);
  assert.deepEqual(c.blueTeam.picks[0]?.coreItemImageUrls, []);
  assert.deepEqual(c.objectives.blueTeam, { dragons: 1, dragonTypes: ['fire'], elders: 2, barons: 3, towers: 4, inhibitors: 5 });
  assert.equal(c.objectives.redTeam.dragons, 6);
  assert.equal(c.objectives.redTeam.barons, 0);
  // objectives 가 객체가 아니어도 터지지 않는다
  assert.equal(toMatchChampionPick({ objectives: 'x' }).objectives.blueTeam.towers, 0);
});

test('라이브 이벤트: 빈 객체는 기본값, 객체가 아니면 메시지와 함께 던진다', () => {
  assert.deepEqual(toMatchLiveEvents({}), {
    gameId: null, blueTeamName: null, blueTeamImageUrl: null, redTeamName: null, redTeamImageUrl: null, events: [],
  });
  assert.throws(() => toMatchLiveEvents([]), { name: 'TypeError', message: /events/ });
});

test('라이브 이벤트: 종류는 대소문자 무시, 모르면 unknown, 필드를 모두 읽는다', () => {
  const r = toMatchLiveEvents({
    gameId: 'g', blueTeamName: 'B', blueTeamImageUrl: 'bi', redTeamName: 'R', redTeamImageUrl: 'ri',
    events: [
      { type: 'kill', gameTime: '1:02', gameTimeSeconds: 62, killer: { playerName: 'k', championName: 'kc', teamSide: 'Blue', championImageUrl: 'u' }, victim: {}, teamKillCount: 0, subType: 's', teamSide: 'Red', teamName: 'R', count: 2 },
      { type: 'Dragon' }, { type: 'BARON' }, { type: 'tower' }, { type: 'inhibitor' }, { type: 'nexus' }, { type: 'x' }, {}, { type: 7 },
    ],
  });
  assert.equal(r.gameId, 'g');
  assert.equal(r.blueTeamName, 'B');
  assert.equal(r.blueTeamImageUrl, 'bi');
  assert.equal(r.redTeamName, 'R');
  assert.equal(r.redTeamImageUrl, 'ri');
  assert.deepEqual(r.events.map((e) => e.type), ['kill', 'dragon', 'baron', 'tower', 'inhibitor', 'nexus', 'unknown', 'unknown', 'unknown']);
  assert.deepEqual(r.events[0], {
    type: 'kill', gameTime: '1:02', gameTimeSeconds: 62,
    killer: { playerName: 'k', championName: 'kc', teamSide: 'Blue', championImageUrl: 'u' },
    victim: { playerName: '', championName: '', teamSide: '', championImageUrl: null },
    teamKillCount: 0, subType: 's', teamSide: 'Red', teamName: 'R', count: 2,
  });
  assert.deepEqual(r.events[1], { type: 'dragon', gameTime: '', gameTimeSeconds: 0, killer: null, victim: null, teamKillCount: null, subType: null, teamSide: null, teamName: null, count: null });
});
