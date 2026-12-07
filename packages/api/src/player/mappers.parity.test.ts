import test from 'node:test';
import assert from 'node:assert/strict';

import { toPlayerDetail, toPlayerSoloRank } from './mappers';

test('prod 실측 — UTC(Z) 시각도 읽는다', () => {
  const d = toPlayerDetail({
    nextMatch: { matchId: '1', scheduledAt: '2026-10-24T23:00:00Z', bestOf: 1 },
  });
  assert.equal(d.nextMatch?.scheduledAt?.getTime(), Date.UTC(2026, 9, 24, 23));
  assert.equal(d.nextMatch?.bestOf, 1);
});

test('솔랭에서 만난 선수 — 없으면 빈 목록', () => {
  assert.deepEqual(toPlayerSoloRank({}).metPlayers, []);
});

test('솔랭에서 만난 선수 — 팀은 null 가능, 시각은 오프셋을 반영한다', () => {
  const m = toPlayerSoloRank({
    metPlayers: [
      {
        playerId: 223,
        playerName: 'Zeka',
        teamCode: null,
        sameTeamGames: 1,
        sameTeamWins: 1,
        opponentGames: 2,
        opponentWins: 2,
        opponentLosses: 0,
        lastMetAt: '2026-10-24T01:42:33+09:00',
      },
    ],
  }).metPlayers[0];
  assert.equal(m?.teamCode, null);
  assert.equal(m?.opponentWins, 2);
  assert.equal(m?.lastMetAt?.getTime(), Date.UTC(2026, 9, 23, 16, 42, 33));
});
