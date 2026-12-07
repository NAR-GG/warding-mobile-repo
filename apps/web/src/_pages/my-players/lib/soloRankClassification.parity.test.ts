import test from 'node:test';
import assert from 'node:assert/strict';
import { overseasRegion } from 'warding-api';
import type { FinishedSoloPlayer, LiveSoloPlayer, PlayerSubscription, SoloRankSnapshot } from 'warding-api';

import { classify } from './classify';

const sub = (name: string): PlayerSubscription => ({
  playerId: 0,
  playerName: name,
  playerImageUrl: '',
  role: 'MID',
  teamId: 0,
  teamCode: 'T1',
  teamName: 'T1',
  teamImageUrl: '',
  subscribed: true,
  startEnabled: true,
  endEnabled: true,
});

const live = (name: string, elapsedSeconds: number): LiveSoloPlayer => ({
  name,
  teamCode: 'T1',
  champion: '아리',
  elapsedSeconds,
  playerImageUrl: null,
  championImageUrl: null,
  startedAt: null,
  playerId: null,
  cheerTotal: 0,
  cheerMine: 0,
  platform: null,
  teamImageUrl: null,
});

const done = (name: string, minutesAgo: number, teamCode = 'T1', won = true): FinishedSoloPlayer => ({
  name,
  teamCode,
  won,
  minutesAgo,
  durationMinutes: null,
  playerImageUrl: null,
  cheerTotal: 0,
  playerId: null,
});

const names = (list: readonly { player: PlayerSubscription }[]) => list.map((e) => e.player.playerName);

test('Dart solo_rank_classification_test — 스냅샷이 null 이면 진행·종료 모두 비어 있다', () => {
  const c = classify([sub('Faker')], null);
  assert.equal(c.live.length, 0);
  assert.equal(c.played.length, 0);
});

test('Dart solo_rank_classification_test — 진행 중인 선수는 끝난 경기에서 뺀다', () => {
  const snap: SoloRankSnapshot = { live: [live('Faker', 100)], finished: [done('Faker', 5), done('Oner', 7)] };
  const c = classify([sub('Faker'), sub('Oner')], snap);
  assert.deepEqual(names(c.live), ['Faker']);
  assert.deepEqual(names(c.played), ['Oner']);
});

test('Dart solo_rank_classification_test — 끝난 경기는 선수당 가장 최근(minutesAgo 최소) 1건만 남긴다', () => {
  const snap: SoloRankSnapshot = { live: [], finished: [done('Faker', 30), done('Faker', 5), done('Faker', 12)] };
  const c = classify([sub('Faker')], snap);
  assert.equal(c.played.length, 1);
  assert.equal(c.played[0]?.finished?.minutesAgo, 5);
});

test('Dart solo_rank_classification_test — minutesAgo 가 같으면 먼저 온 것을 지킨다', () => {
  const first = done('Faker', 5);
  const second = done('Faker', 5, 'GEN', false);
  const c = classify([sub('Faker')], { live: [], finished: [first, second] });
  assert.equal(c.played[0]?.finished, first);
});

test('Dart solo_rank_classification_test — 구독한 선수만 남긴다', () => {
  const snap: SoloRankSnapshot = {
    live: [live('Faker', 1), live('Oner', 2)],
    finished: [done('Keria', 3), done('Gumayusi', 4)],
  };
  const c = classify([sub('Faker'), sub('Keria')], snap);
  assert.deepEqual(names(c.live), ['Faker']);
  assert.deepEqual(names(c.played), ['Keria']);
});

test('Dart solo_rank_classification_test — 구독이 비어 있으면 아무도 남지 않는다', () => {
  const c = classify([], { live: [live('Faker', 1)], finished: [done('Oner', 3)] });
  assert.equal(c.live.length, 0);
  assert.equal(c.played.length, 0);
});

test('Dart solo_rank_classification_test — 정렬: 진행 중은 경과가 짧은 순, 끝난 경기는 최근 순', () => {
  const snap: SoloRankSnapshot = {
    live: [live('b', 20), live('a', 10), live('c', 10)],
    finished: [done('x', 2), done('y', 1), done('z', 1)],
  };
  const c = classify(['a', 'b', 'c', 'x', 'y', 'z'].map(sub), snap);
  assert.deepEqual(names(c.live), ['a', 'c', 'b']);
  assert.deepEqual(names(c.played), ['y', 'z', 'x']);
});

test('Dart solo_rank_classification_test — overseasRegion: KR·미지정은 null, 해외는 숫자를 뗀 대문자', () => {
  assert.equal(overseasRegion(null), null);
  assert.equal(overseasRegion(''), null);
  assert.equal(overseasRegion('KR'), null);
  assert.equal(overseasRegion('kr'), null);
  assert.equal(overseasRegion('NA1'), 'NA');
  assert.equal(overseasRegion('euw1'), 'EUW');
  assert.equal(overseasRegion('NA'), 'NA');
});
