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
  toPlayerReviewPage,
  toPlayerSoloRank,
  toPlayerWorlds,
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
  assert.equal(typeof d.stats.worldsRating?.average, 'number');
});

test('상세: 알림 기본값은 시작 켜짐·종료 꺼짐 (Dart 와 같다)', () => {
  const d = toPlayerDetail({});
  assert.equal(d.startEnabled, true);
  assert.equal(d.endEnabled, false);
  assert.equal(d.subscribed, false);
  assert.equal(d.nextMatch, null);
  assert.equal(d.stats.worldsRating, null);
});

test('월즈: 전적·지표·경기·챔피언·평점', () => {
  const w = toPlayerWorlds(fx('player-worlds'));
  assert.equal(w.games, w.wins + w.losses);
  assert.ok(w.stats.length > 0);
  assert.equal(typeof w.stats[0]!.positionRank, 'number');
  assert.ok(w.matches.length > 0);
  assert.ok(w.matches[0]!.playedAt instanceof Date);
  assert.ok(w.champions.length > 0);
  assert.ok(w.rating !== null);
  // 분포는 별점 → 비율
  const keys = Object.keys(w.rating!.distribution).map(Number);
  assert.ok(keys.every((k) => k >= 1 && k <= 5));
});

test('월즈: 지표 순위가 없으면 null 이다 (0 으로 채우지 않는다)', () => {
  const w = toPlayerWorlds({ stats: [{ key: 'KDA', value: 2 }] });
  assert.equal(w.stats[0]!.positionRank, null);
  assert.equal(w.stats[0]!.positionAvg, null);
  assert.equal(w.rating, null);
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

test('한줄평 페이지', () => {
  const p = toPlayerReviewPage(fx('player-worlds-reviews'));
  assert.equal(typeof p.totalCount, 'number');
  assert.equal(typeof p.hasNext, 'boolean');
});

test('한줄평: 게임·참가자 id 가 없으면 열 수 없는 항목이다', () => {
  const p = toPlayerReviewPage({ reviews: [{ rating: 5, comment: 'x' }] });
  assert.equal(p.reviews[0]!.gameId, null);
  assert.equal(p.reviews[0]!.participantId, null);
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
    toPlayerWorlds({});
    toPlayerSoloRank({});
    toPlayerReviewPage({});
  });
});
