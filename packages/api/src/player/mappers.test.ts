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
