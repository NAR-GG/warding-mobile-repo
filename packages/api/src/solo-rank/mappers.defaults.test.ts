// 솔로랭크 매퍼 기본값·경계 테스트 — 뮤테이션 테스트에서 살아남은 분기를 고정한다.
import assert from 'node:assert/strict';
import test from 'node:test';

import { overseasRegion, toPlayerSubscription, toPlayerSubscriptions, toSoloRankSnapshot } from './mappers';

const NOW = new Date('2026-12-07T00:00:00Z');

test('toPlayerSubscription(솔랭): 기본값(알림 플래그 켜짐)', () => {
  assert.deepEqual(toPlayerSubscription({}), {
    playerId: 0, playerName: '', playerImageUrl: '', role: '', teamId: 0, teamCode: '', teamName: '',
    teamImageUrl: '', subscribed: false, startEnabled: true, endEnabled: true,
  });
  const p = toPlayerSubscription({ subscribed: true, startEnabled: false, endEnabled: false, teamId: 4 });
  assert.deepEqual([p.subscribed, p.startEnabled, p.endEnabled, p.teamId], [true, false, false, 4]);
  assert.throws(() => toPlayerSubscriptions({}), /player-subscriptions/);
  assert.equal(toPlayerSubscriptions([{}, null, 3]).length, 1);
});

test('스냅샷: 객체가 아니면 던지고, 빈 객체는 빈 목록', () => {
  assert.throws(() => toSoloRankSnapshot(null, NOW), /solo-rank/);
  assert.throws(() => toSoloRankSnapshot([], NOW), TypeError);
  assert.deepEqual(toSoloRankSnapshot({}, NOW), { live: [], finished: [] });
});

test('진행 중: 빈 객체 기본값', () => {
  assert.deepEqual(toSoloRankSnapshot({ live: [{}] }, NOW).live[0], {
    name: '', teamCode: '', champion: '', elapsedSeconds: 0, playerImageUrl: null, championImageUrl: null,
    startedAt: null, playerId: null, cheerTotal: 0, cheerMine: 0, platform: null, teamImageUrl: null,
  });
});

test('진행 중: 값 매핑과 경과 시간(미래는 0, 소수는 내림, offset 없으면 KST)', () => {
  const live = toSoloRankSnapshot(
    {
      live: [
        { playerName: 'p', teamCode: 'T', championName: 'c', startedAt: '2026-12-06T23:58:30Z', playerImageUrl: 'pu', championImageUrl: 'cu', playerId: 7, cheerTotal: 5, cheerMine: 2, platform: 'EUW1', teamImageUrl: 'tu' },
        { startedAt: '2026-12-07T00:10:00Z' },
        { startedAt: '2026-12-07T09:00:00' }, // KST 09:00 = NOW
        { startedAt: '2026-12-06T23:59:59.500Z' },
      ],
    },
    NOW,
  ).live;
  assert.deepEqual(live[0], {
    name: 'p', teamCode: 'T', champion: 'c', elapsedSeconds: 90, playerImageUrl: 'pu', championImageUrl: 'cu',
    startedAt: new Date('2026-12-06T23:58:30Z'), playerId: 7, cheerTotal: 5, cheerMine: 2, platform: 'EUW1', teamImageUrl: 'tu',
  });
  assert.equal(live[1]?.elapsedSeconds, 0);
  assert.equal(live[2]?.elapsedSeconds, 0);
  assert.equal(live[3]?.elapsedSeconds, 0); // 0.5초 → 내림
});

test('종료: win 이 불리언이 아닌 행은 버리고, false 는 남긴다', () => {
  const f = toSoloRankSnapshot({ finished: [{ win: true }, { win: false }, { win: 'true' }, {}, { win: null }, { win: 1 }] }, NOW).finished;
  assert.deepEqual(f.map((x) => x.won), [true, false]);
});

test('종료: 기본값과 값 매핑', () => {
  assert.deepEqual(toSoloRankSnapshot({ finished: [{ win: true }] }, NOW).finished[0], {
    name: '', teamCode: '', won: true, minutesAgo: 0, durationMinutes: null, playerImageUrl: null, cheerTotal: 0, playerId: null,
  });
  const f = toSoloRankSnapshot(
    { finished: [{ win: false, playerName: 'p', teamCode: 'T', endedAt: '2026-12-06T22:30:30Z', durationSeconds: 1859, playerImageUrl: 'u', cheerTotal: 3, playerId: 9 }] },
    NOW,
  ).finished[0];
  assert.deepEqual(f, { name: 'p', teamCode: 'T', won: false, minutesAgo: 89, durationMinutes: 30, playerImageUrl: 'u', cheerTotal: 3, playerId: 9 });
});

test('종료: 시간 경계(59초→0분, 60초→1분, 미래→0, 소요 0초→0분)', () => {
  const at = (iso: string) => toSoloRankSnapshot({ finished: [{ win: true, endedAt: iso }] }, NOW).finished[0]?.minutesAgo;
  assert.equal(at('2026-12-06T23:59:01Z'), 0);
  assert.equal(at('2026-12-06T23:59:00Z'), 1);
  assert.equal(at('2026-12-07T00:05:00Z'), 0);
  assert.equal(toSoloRankSnapshot({ finished: [{ win: true, durationSeconds: 0 }] }, NOW).finished[0]?.durationMinutes, 0);
  assert.equal(toSoloRankSnapshot({ finished: [{ win: true, durationSeconds: 59 }] }, NOW).finished[0]?.durationMinutes, 0);
});

test('overseasRegion: KR·빈 값·null 은 null, 숫자 접미사만 뗀다', () => {
  assert.equal(overseasRegion(null), null);
  assert.equal(overseasRegion(''), null);
  assert.equal(overseasRegion('KR'), null);
  assert.equal(overseasRegion('kr'), null);
  assert.equal(overseasRegion('euw1'), 'EUW');
  assert.equal(overseasRegion('NA1'), 'NA');
  assert.equal(overseasRegion('NA12'), 'NA');
  assert.equal(overseasRegion('1NA'), '1NA');
  assert.equal(overseasRegion('KR2'), 'KR');
});
