import test from 'node:test';
import assert from 'node:assert/strict';

import { toMyReviewPage } from './mappers';
import { hasMore } from './types';

const item = (id: number, extra: Record<string, unknown> = {}) => ({
  ratingId: id,
  gameId: `g${id}`,
  participantId: 10 + id,
  playerId: 20 + id,
  playerName: `name${id}`,
  playerImageUrl: `pimg${id}`,
  teamSide: 'BLUE',
  role: 'MID',
  championName: 'Ahri',
  rating: 9,
  comment: `c${id}`,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-02T00:00:00Z',
  profileImageUrl: 'prof',
  teamImageUrl: 'team',
  ...extra,
});

test('Dart my_rating_dto_test — 페이지·항목·매치정보 파싱', () => {
  const p = toMyReviewPage({
    ratings: [
      {
        ratingId: 7,
        gameId: '113990000000000001',
        participantId: 3,
        playerId: 42,
        playerName: 'Faker',
        playerImageUrl: 'https://img/faker.png',
        teamSide: 'BLUE',
        role: 'MID',
        championName: 'Galio',
        rating: 5,
        comment: '역시 페이커',
        createdAt: '2026-04-20T18:00:00',
        updatedAt: '2026-04-20T18:00:00',
        match: {
          matchId: 'm-1',
          gameOrder: 2,
          leagueName: 'LCK 2025 스프링',
          matchTitle: 'DNS vs T1',
          blueTeamCode: 'DNS',
          redTeamCode: 'T1',
          matchDate: '2026-04-01T18:00:00',
        },
      },
    ],
    page: 0,
    size: 20,
    totalElements: 3,
    totalPages: 1,
  });

  assert.equal(p.totalElements, 3);
  assert.equal(hasMore(p), false);
  assert.equal(p.ratings.length, 1);
  const r = p.ratings[0]!;
  assert.equal(r.ratingId, 7);
  assert.equal(r.playerName, 'Faker');
  assert.equal(r.rating, 5);
  assert.equal(r.comment, '역시 페이커');
  assert.notEqual(r.match, null);
  assert.equal(r.match!.leagueName, 'LCK 2025 스프링');
  assert.equal(r.match!.gameOrder, 2);
  assert.equal(r.match!.matchTitle, 'DNS vs T1');
  assert.equal(r.match!.blueTeamCode, 'DNS');
  assert.equal(r.match!.redTeamCode, 'T1');
});

test('Dart my_rating_dto_test — match·comment 가 null 이고 다음 페이지가 있을 때', () => {
  const p = toMyReviewPage({
    ratings: [item(1, { comment: null, match: null, playerImageUrl: '', teamSide: 'RED', role: 'TOP', rating: 4 })],
    page: 0,
    size: 20,
    totalElements: 50,
    totalPages: 3,
  });
  assert.equal(hasMore(p), true);
  assert.equal(p.ratings[0]!.match, null);
  assert.equal(p.ratings[0]!.comment, null);
});

test('Dart my_rating_mapper_test — 페이지 메타를 옮긴다(마지막 페이지는 hasMore false)', () => {
  const p = toMyReviewPage({ ratings: [], page: 2, size: 20, totalElements: 55, totalPages: 3 });
  assert.deepEqual(p.ratings, []);
  assert.equal(p.page, 2);
  assert.equal(p.totalElements, 55);
  assert.equal(p.totalPages, 3);
  assert.equal(hasMore(p), false);
});

test('Dart my_rating_mapper_test — 항목의 모든 필드를 옮기고 순서를 지킨다', () => {
  const p = toMyReviewPage({ ratings: [item(2), item(1)], page: 0, size: 2, totalElements: 2, totalPages: 1 });
  assert.deepEqual(p.ratings.map((r) => r.ratingId), [2, 1]);
  const r = p.ratings[0]!;
  assert.equal(r.gameId, 'g2');
  assert.equal(r.participantId, 12);
  assert.equal(r.playerId, 22);
  assert.equal(r.playerName, 'name2');
  assert.equal(r.playerImageUrl, 'pimg2');
  assert.equal(r.teamSide, 'BLUE');
  assert.equal(r.role, 'MID');
  assert.equal(r.championName, 'Ahri');
  assert.equal(r.rating, 9);
  assert.equal(r.comment, 'c2');
  assert.equal(r.createdAt?.toISOString(), '2026-01-01T00:00:00.000Z');
  assert.equal(r.updatedAt?.toISOString(), '2026-01-02T00:00:00.000Z');
  assert.equal(r.profileImageUrl, 'prof');
  assert.equal(r.teamImageUrl, 'team');
});

test('Dart my_rating_mapper_test — match 가 없으면 null, 있으면 필드를 옮긴다', () => {
  const p = toMyReviewPage({
    ratings: [
      item(1),
      item(2, {
        match: {
          matchId: 'm1',
          gameOrder: 3,
          leagueName: 'LCK',
          matchTitle: 'T1 vs GEN',
          blueTeamCode: 'T1',
          redTeamCode: 'GEN',
          matchDate: '2026-03-04T00:00:00Z',
        },
      }),
    ],
    page: 0,
    size: 2,
    totalElements: 2,
    totalPages: 1,
  });
  assert.equal(p.ratings[0]!.match, null);
  const m = p.ratings[1]!.match!;
  assert.equal(m.matchId, 'm1');
  assert.equal(m.gameOrder, 3);
  assert.equal(m.leagueName, 'LCK');
  assert.equal(m.matchTitle, 'T1 vs GEN');
  assert.equal(m.blueTeamCode, 'T1');
  assert.equal(m.redTeamCode, 'GEN');
  assert.equal(m.matchDate?.toISOString(), '2026-03-04T00:00:00.000Z');
});

test('Dart my_rating_mapper_test — hasMore 는 다음 페이지가 남았을 때 true', () => {
  assert.equal(hasMore(toMyReviewPage({ ratings: [], page: 0, size: 1, totalElements: 5, totalPages: 5 })), true);
});
