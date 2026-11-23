// 내 솔랭·월즈 솔랭 매퍼 회귀 테스트 — `tsx --test` 로 돈다.
//
// fixture 는 실제 서버 응답이다(2026-11-24, 로그인 계정에서 받음). 계정 고유 값
// (`cheerMine`)만 0 으로 중립화했다. 타입 체크는 런타임 응답을 보지 않으므로 이쪽이
// 실제 형식과 널 가능성을 지킨다.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  overseasRegion,
  toPlayerSubscription,
  toPlayerSubscriptions,
  toSoloRankSnapshot,
  toWorldsSoloSnapshot,
} from './mappers';

const here = dirname(fileURLToPath(import.meta.url));
const fx = (name: string) =>
  JSON.parse(readFileSync(join(here, 'fixtures', `${name}.json`), 'utf8'));

// 고정 시각 — fixture 의 startedAt/endedAt 은 과거라 경과가 양수로 나온다.
const NOW = new Date('2030-01-01T00:00:00Z');

test('내 솔랭: 실제 응답을 옮긴다 (팀 코드가 null 이어도 빈 문자열)', () => {
  const s = toSoloRankSnapshot(fx('my-solo-rank'), NOW);
  assert.ok(s.live.length > 0);
  assert.ok(s.finished.length > 0);
  const l = s.live[0]!;
  assert.equal(typeof l.name, 'string');
  assert.equal(l.teamCode, ''); // 실측: null
  assert.equal(l.teamImageUrl, null);
  assert.ok(l.startedAt instanceof Date);
  assert.ok(l.elapsedSeconds > 0);
  assert.equal(typeof s.finished[0]!.won, 'boolean');
  assert.ok(s.finished[0]!.minutesAgo > 0);
});

test('승패가 불리언이 아닌 종료 행은 버린다', () => {
  const s = toSoloRankSnapshot(
    { live: [], finished: [{ playerName: 'a', win: true }, { playerName: 'b' }, { playerName: 'c', win: null }] },
    NOW,
  );
  assert.deepEqual(s.finished.map((f) => f.name), ['a']);
});

test('시작 시각이 없으면 경과 0, 종료 시각이 없으면 0분 전', () => {
  const s = toSoloRankSnapshot({ live: [{ playerName: 'a' }], finished: [{ playerName: 'b', win: false }] }, NOW);
  assert.equal(s.live[0]!.elapsedSeconds, 0);
  assert.equal(s.finished[0]!.minutesAgo, 0);
  assert.equal(s.finished[0]!.durationMinutes, null);
});

test('종료 시각이 미래면 0분 전이다 (기기 시계가 앞설 때)', () => {
  const s = toSoloRankSnapshot(
    { live: [], finished: [{ playerName: 'b', win: true, endedAt: '2031-01-01T00:00:00Z' }] },
    NOW,
  );
  assert.equal(s.finished[0]!.minutesAgo, 0);
});

test('경기 시간은 분으로 내림한다', () => {
  const s = toSoloRankSnapshot({ live: [], finished: [{ win: true, durationSeconds: 1799 }] }, NOW);
  assert.equal(s.finished[0]!.durationMinutes, 29);
});

test('구독 선수: 팀 정보가 null 이어도 빈 값으로 채운다', () => {
  const subs = toPlayerSubscriptions(fx('my-player-subscriptions'));
  assert.ok(subs.length > 0);
  const p = subs[0]!;
  assert.equal(p.teamId, 0);
  assert.equal(p.teamCode, '');
  assert.equal(p.teamName, '');
  assert.equal(p.teamImageUrl, '');
  assert.equal(p.subscribed, true);
});

test('구독 선수: 알림 기본값은 시작·종료 모두 켜짐 (선수 상세와 다르다)', () => {
  const p = toPlayerSubscription({});
  assert.equal(p.startEnabled, true);
  assert.equal(p.endEnabled, true);
  assert.equal(p.subscribed, false);
});

test('월즈 솔랭: 명단·솔랭·오늘 전적·리그', () => {
  const w = toWorldsSoloSnapshot(fx('worlds-solo-rank'), NOW);
  assert.ok(w.players.length > 50);
  assert.ok(w.players.every((p) => p.teamCode !== ''));
  assert.ok(w.solo.finished.length > 0);
  const ids = Object.keys(w.today).map(Number);
  assert.ok(ids.length > 0);
  const t = w.today[ids[0]!]!;
  assert.equal(t.games >= t.wins + t.losses || t.games === t.wins + t.losses, true);
});

test('오늘 전적에 선수 id 가 없으면 건너뛴다', () => {
  const w = toWorldsSoloSnapshot({ today: [{ games: 1 }, { playerId: 5, games: 2, wins: 1, losses: 1 }] }, NOW);
  assert.deepEqual(Object.keys(w.today), ['5']);
});

test('해외 지역 표기: KR 은 없고 숫자는 뗀다', () => {
  assert.equal(overseasRegion(null), null);
  assert.equal(overseasRegion(''), null);
  assert.equal(overseasRegion('kr'), null);
  assert.equal(overseasRegion('EUW1'), 'EUW');
  assert.equal(overseasRegion('na1'), 'NA');
});

test('필드가 비어도 터지지 않는다', () => {
  assert.doesNotThrow(() => {
    toSoloRankSnapshot({}, NOW);
    toWorldsSoloSnapshot({}, NOW);
  });
  assert.throws(() => toPlayerSubscriptions({}), TypeError);
});
