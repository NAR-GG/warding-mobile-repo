import test from 'node:test';
import assert from 'node:assert/strict';

import { toSoloRankSnapshot } from './mappers';

const NOW = new Date('2026-09-25T21:30:00+09:00');

test('Dart api_sources_test — live 는 startedAt 부터 경과 초를, finished 는 종료 후 분·경기 길이를 계산한다', () => {
  const snap = toSoloRankSnapshot(
    {
      live: [
        {
          playerId: 1,
          playerName: 'Faker',
          playerImageUrl: 'https://img/faker.png',
          teamCode: 'T1',
          championName: '아리',
          startedAt: '2026-09-25T21:03:12+09:00',
        },
      ],
      finished: [
        {
          playerId: 2,
          playerName: 'Oner',
          teamCode: 'T1',
          championName: '리 신',
          win: true,
          durationSeconds: 1920,
          endedAt: '2026-09-25T20:48:00+09:00',
        },
      ],
    },
    NOW,
  );

  assert.equal(snap.live.length, 1);
  const live = snap.live[0]!;
  assert.equal(live.name, 'Faker');
  assert.equal(live.teamCode, 'T1');
  assert.equal(live.champion, '아리');
  assert.equal(live.elapsedSeconds, 26 * 60 + 48);
  assert.equal(live.playerImageUrl, 'https://img/faker.png');

  assert.equal(snap.finished.length, 1);
  const done = snap.finished[0]!;
  assert.equal(done.name, 'Oner');
  assert.equal(done.won, true);
  assert.equal(done.minutesAgo, 42);
  assert.equal(done.durationMinutes, 32);
});

test('Dart api_sources_test — 승패를 못 받은 판(win: null)은 끝난 경기에서 뺀다', () => {
  const snap = toSoloRankSnapshot(
    {
      live: [],
      finished: [
        { playerName: 'Oner', teamCode: 'T1', win: null, endedAt: '2026-09-25T21:00:00+09:00' },
        {
          playerName: 'Ruler',
          teamCode: 'HLE',
          win: false,
          durationSeconds: 1500,
          endedAt: '2026-09-25T21:00:00+09:00',
        },
      ],
    },
    NOW,
  );

  assert.deepEqual(snap.finished.map((p) => p.name), ['Ruler']);
  assert.equal(snap.finished[0]!.won, false);
});

test('Dart solo_rank_classification_test — 응원 수 기본값은 0 이다', () => {
  const snap = toSoloRankSnapshot(
    { live: [{ playerName: 'Faker' }], finished: [{ playerName: 'Oner', win: true }] },
    NOW,
  );
  assert.equal(snap.live[0]!.cheerTotal, 0);
  assert.equal(snap.live[0]!.cheerMine, 0);
  assert.equal(snap.finished[0]!.cheerTotal, 0);
});
