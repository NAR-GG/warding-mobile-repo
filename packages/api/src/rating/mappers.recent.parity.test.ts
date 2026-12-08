import test from 'node:test';
import assert from 'node:assert/strict';

import { toRecentRatings } from './mappers';

const NOW = new Date('2026-09-25T21:30:00+09:00');

test('Dart api_sources_test — 선수·챔피언·별점·한줄평·작성자·경과 분을 매핑한다(오프셋 없는 KST 시각)', () => {
  const [r] = toRecentRatings({
    ratings: [
      {
        ratingId: 1,
        gameId: '113990000000000001',
        participantId: 3,
        playerId: 7,
        playerName: 'Chovy',
        championName: '신드라',
        rating: 5,
        comment: '라인전부터 그냥 다른 경기 하던데',
        nickname: '젠지가족#4821',
        playerTeamCode: 'GEN',
        teamSide: 'BLUE',
        createdAt: '2026-09-25T21:18:00',
      },
    ],
    nextCursor: null,
  });

  assert.ok(r);
  assert.equal(r.playerName, 'Chovy');
  assert.equal(r.champion, '신드라');
  assert.equal(r.stars, 5);
  assert.equal(r.comment, '라인전부터 그냥 다른 경기 하던데');
  assert.equal(r.nickname, '젠지가족#4821');
  assert.equal(r.teamCode, 'GEN');
  assert.equal(Math.floor((NOW.getTime() - r.createdAt!.getTime()) / 60_000), 12);
  assert.equal(r.gameId, '113990000000000001');
  assert.equal(r.participantId, 3);
  assert.equal(r.playerId, 7);
  assert.equal(r.teamSide, 'BLUE');
});

test('Dart api_sources_test — 식별자 필드가 없으면 null', () => {
  const [r] = toRecentRatings({
    ratings: [
      {
        playerName: 'Faker',
        championName: '아리',
        rating: 4,
        comment: '좋았다',
        nickname: 'ABLY#1127',
        playerTeamCode: 'T1',
        createdAt: '2026-09-25T21:18:00',
      },
    ],
  });

  assert.ok(r);
  assert.equal(r.gameId, null);
  assert.equal(r.participantId, null);
  assert.equal(r.playerId, null);
  assert.equal(r.teamSide, null);
});
