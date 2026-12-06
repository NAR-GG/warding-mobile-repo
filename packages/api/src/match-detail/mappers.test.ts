// 경기 상세 매퍼 회귀 테스트 — `tsx --test` 로 돈다.
//
// fixture 는 실제 서버 응답이다(실측 2026-11-24, LCK 결승 1세트). 타입 체크는
// 런타임 응답을 보지 않으므로 이쪽이 실제 형식을 지킨다.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

import { toMatchChampionPick, toMatchGames, toMatchInfo, toMatchLiveEvents } from './mappers';

const here = dirname(fileURLToPath(import.meta.url));
const read = (name: string) => JSON.parse(readFileSync(join(here, 'fixtures', name), 'utf8'));

test('경기 정보: 일정과 같은 모양이다', () => {
  const m = toMatchInfo(read('match.json'));
  assert.equal(m.matchId, '117030752644841643');
  assert.equal(m.teamA.teamCode, 'GEN');
  assert.equal(m.teamB.score, 1);
  assert.equal(m.bestOf, 5);
});

test('세트 목록: 오름차순·ENDED, 응답에 팀 정보가 없으면 경기 정보는 null', () => {
  const { games, match } = toMatchGames(read('games.json'), '117030752644841643');
  assert.deepEqual(
    games.map((g) => g.gameOrder),
    [1, 2, 3, 4],
  );
  assert.ok(games.every((g) => g.status === 'ENDED' && g.gameId !== ''));
  assert.equal(games[0]?.winnerTeamCode, 'HLE');
  assert.equal(match, null);
});

test('세트 목록: 배열 자체·정수 gameId·역순도 받는다', () => {
  const { games } = toMatchGames(
    [
      { gameId: 7, setNumber: 2 },
      { gameId: 6, gameOrder: 1, status: 'live' },
    ],
    'm',
  );
  assert.deepEqual(
    games.map((g) => [g.gameId, g.gameOrder, g.status]),
    [
      ['6', 1, 'LIVE'],
      ['7', 2, 'SCHEDULED'],
    ],
  );
});

test('챔피언 픽: 양 팀 5픽·5밴, 오브젝트, 룬·아이템', () => {
  const c = toMatchChampionPick(read('champions.json'));
  assert.equal(c.blueTeam.picks.length, 5);
  assert.equal(c.redTeam.bans.length, 5);
  assert.equal(c.blueTeam.picks[0]?.position, 'top');
  assert.ok(c.blueTeam.picks[0]?.championName !== '');
  assert.equal(c.objectives.redTeam.barons, 1);
  assert.deepEqual(c.objectives.blueTeam.dragonTypes, ['mountain', 'chemtech']);
  const p = c.blueTeam.picks[0];
  assert.ok(p !== undefined);
  assert.ok(p.runes !== null && p.runes.primary.runes.length > 0);
  assert.ok(p.items !== null && p.items.core.length > 0);
  assert.equal(p.items?.questItem, null);
  assert.ok(p.killParticipation > 0 && p.killParticipation <= 1);
  assert.equal(c.blueTeam.summary.kills, 13);
});

test('챔피언 픽: 빈 객체도 터지지 않는다', () => {
  const c = toMatchChampionPick({});
  assert.equal(c.blueTeam.picks.length, 0);
  assert.equal(c.objectives.blueTeam.towers, 0);
  assert.throws(() => toMatchChampionPick(null), TypeError);
});

test('라이브 이벤트: 종류별로 읽는다', () => {
  const e = toMatchLiveEvents(read('events.json'));
  assert.ok(e.events.length > 0);
  const kinds = new Set(e.events.map((x) => x.type));
  assert.ok(kinds.has('kill') && kinds.has('tower'));
  const kill = e.events.find((x) => x.type === 'kill')!;
  assert.ok(kill.killer !== null && kill.victim !== null);
  assert.ok(kill.teamKillCount !== null);
  const tower = e.events.find((x) => x.type === 'tower')!;
  assert.equal(tower.killer, null);
  assert.ok(tower.teamSide === 'Red' || tower.teamSide === 'Blue');
  assert.equal(e.blueTeamName, 'Gen.g');
});

test('라이브 이벤트: 모르는 종류는 unknown', () => {
  const e = toMatchLiveEvents({ events: [{ type: 'HERALD', gameTime: '5:00' }] });
  assert.equal(e.events[0]?.type, 'unknown');
});
