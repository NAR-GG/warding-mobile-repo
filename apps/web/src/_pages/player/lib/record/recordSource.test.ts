import assert from 'node:assert/strict';
import test from 'node:test';

import type { PlayerWorlds, PlayerWorldsGame } from 'warding-api';

import { toOfficialSections } from './recordSource';

const game = (over: Partial<PlayerWorldsGame> = {}): PlayerWorldsGame => ({
  gameId: 1,
  playedAt: new Date('2026-10-27T05:00:00Z'),
  win: true,
  stage: '스위스',
  opponentTeamCode: 'CFO',
  opponentTeamName: 'CTBC Flying Oyster',
  opponentTeamImageUrl: null,
  championName: 'KSante',
  championImageUrl: 'https://img/k.png',
  kills: 4,
  deaths: 1,
  assists: 7,
  rating: 4.5,
  ...over,
});
const worlds = (games: PlayerWorldsGame[]): PlayerWorlds => ({
  record: { games: games.length, wins: 0, losses: 0 },
  games,
  rating: null,
});

test('응답이 없거나 세트가 비면 섹션이 없다', () => {
  assert.deepEqual(toOfficialSections(null, 540), []);
  assert.deepEqual(toOfficialSections(worlds([]), 540), []);
});

test('월즈 한 섹션 — 제목은 최신 세트의 연도, 값은 그대로', () => {
  const [s] = toOfficialSections(worlds([game()]), 540);
  assert.equal(s?.title, 'WORLDS 2026');
  assert.equal(s?.subtitle, null);
  assert.deepEqual(s?.games[0], {
    id: 1,
    win: true,
    championName: 'KSante',
    championImageUrl: 'https://img/k.png',
    opponent: 'CFO',
    note: '10.27 · 스위스',
    kills: 4,
    deaths: 1,
    assists: 7,
    rating: 4.5,
  });
});

test('스테이지를 모르면 날짜만, 평점이 없으면 null', () => {
  const [s] = toOfficialSections(worlds([game({ stage: null, rating: null })]), 540);
  assert.equal(s?.games[0]?.note, '10.27');
  assert.equal(s?.games[0]?.rating, null);
});

test('날짜는 기기 오프셋을 따른다 — 같은 순간이 오프셋에 따라 다른 날이 된다', () => {
  const at = new Date('2026-10-27T20:00:00Z'); // KST 10-28 05:00 / UTC-8 10-27 12:00
  assert.equal(toOfficialSections(worlds([game({ playedAt: at })]), 540)[0]?.games[0]?.note, '10.28 · 스위스');
  assert.equal(toOfficialSections(worlds([game({ playedAt: at })]), -480)[0]?.games[0]?.note, '10.27 · 스위스');
});

test('시각을 모르면 날짜 없이 스테이지만, 제목은 연도 없이', () => {
  const [s] = toOfficialSections(worlds([game({ playedAt: null })]), 540);
  assert.equal(s?.title, 'WORLDS');
  assert.equal(s?.games[0]?.note, '스위스');
});

test('상대 팀 코드가 없으면 이름, 둘 다 없으면 "-"', () => {
  const [s] = toOfficialSections(
    worlds([game({ gameId: 1, opponentTeamCode: null }), game({ gameId: 2, opponentTeamCode: null, opponentTeamName: null })]),
    540,
  );
  assert.deepEqual(s?.games.map((g) => g.opponent), ['CTBC Flying Oyster', '-']);
});

test('같은 날 같은 상대의 세트도 id 가 달라 key 가 겹치지 않는다', () => {
  const [s] = toOfficialSections(worlds([game({ gameId: 10 }), game({ gameId: 11 })]), 540);
  assert.equal(new Set(s?.games.map((g) => g.id)).size, 2);
});
