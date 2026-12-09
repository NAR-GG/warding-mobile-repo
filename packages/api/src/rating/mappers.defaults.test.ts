// 평점 매퍼 기본값·경계 테스트 — 뮤테이션 테스트에서 살아남은 분기를 고정한다.
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  toGameRatings,
  toMyRating,
  toMyReviewPage,
  toPlayerRatingDetail,
  toRatedMatch,
  toRatingDistribution,
  toRatingPlayerDetail,
  toRecentRating,
  toRecentRatings,
  toReview,
  toMyReviewItem,
} from './mappers';

const PLAYER_DEFAULT = {
  participantId: 0,
  playerId: 0,
  playerName: '',
  playerImageUrl: '',
  teamSide: '',
  role: '',
  championName: '',
  kills: 0,
  deaths: 0,
  assists: 0,
};

test('toRecentRating: 빈 객체는 null·빈 문자열·0 으로 떨어진다', () => {
  assert.deepEqual(toRecentRating({}), {
    ratingId: null,
    gameId: null,
    participantId: null,
    playerId: null,
    playerName: '',
    champion: '',
    stars: 0,
    comment: '',
    nickname: '',
    teamCode: '',
    teamSide: null,
    createdAt: null,
    matchId: null,
    gameOrder: null,
  });
});

test('toRecentRating: 필드 이름 매핑(championName→champion, rating→stars, playerTeamCode→teamCode)', () => {
  const r = toRecentRating({
    ratingId: 1,
    gameId: 'g',
    participantId: 2,
    playerId: 3,
    playerName: 'p',
    championName: 'c',
    rating: 4.5,
    comment: 'hi',
    nickname: 'n',
    playerTeamCode: 'T1',
    teamSide: 'Blue',
    createdAt: '2026-12-07T09:00:00',
  });
  assert.equal(r.champion, 'c');
  assert.equal(r.stars, 4.5);
  assert.equal(r.teamCode, 'T1');
  assert.equal(r.teamSide, 'Blue');
  assert.equal(r.createdAt?.toISOString(), '2026-12-07T00:00:00.000Z'); // offset 없으면 KST
});

test('toRecentRatings: 래퍼가 객체가 아니면 던지고, ratings 가 없으면 빈 배열', () => {
  assert.throws(() => toRecentRatings([]), TypeError);
  assert.throws(() => toRecentRatings(null), /객체가 아니다/);
  assert.deepEqual(toRecentRatings({}), []);
});

test('toRatingDistribution·toMyRating·toRatingPlayerDetail 기본값', () => {
  assert.deepEqual(toRatingDistribution({}), { rating: 0, count: 0, percentage: 0 });
  assert.deepEqual(toRatingDistribution({ rating: 5, count: 2, percentage: 12.5 }), { rating: 5, count: 2, percentage: 12.5 });
  assert.deepEqual(toMyRating({}), { ratingId: 0, rating: 0, comment: null });
  assert.deepEqual(toRatingPlayerDetail({}), PLAYER_DEFAULT);
});

test('toReview: 빈 객체 → 기본값, mine 은 기본 false(남의 리뷰에 삭제 버튼 방지)', () => {
  assert.deepEqual(toReview({}), {
    ratingId: 0,
    nickname: '',
    profileImageUrl: null,
    teamImageUrl: null,
    rating: 0,
    comment: null,
    mine: false,
    createdAt: null,
    updatedAt: null,
  });
  assert.equal(toReview({ mine: true }).mine, true);
  assert.equal(toReview({ createdAt: '2026-12-07T00:00:00Z' }).createdAt?.toISOString(), '2026-12-07T00:00:00.000Z');
});

test('toPlayerRatingDetail: 객체가 아니면 던지고, 빈 객체는 전부 기본값(rateable=false·myRating=null)', () => {
  assert.throws(() => toPlayerRatingDetail(null), /PlayerRatingDetail/);
  assert.throws(() => toPlayerRatingDetail([]), TypeError);
  assert.deepEqual(toPlayerRatingDetail({}), {
    gameId: '',
    rateable: false,
    player: PLAYER_DEFAULT,
    averageRating: 0,
    ratingCount: 0,
    distribution: [],
    myRating: null,
    reviews: [],
    page: 0,
    size: 0,
    totalElements: 0,
    totalPages: 0,
  });
});

test('toPlayerRatingDetail: player 가 객체가 아니면 빈 선수로, 값이 있으면 그대로', () => {
  assert.deepEqual(toPlayerRatingDetail({ player: 'x' }).player, PLAYER_DEFAULT);
  assert.deepEqual(toPlayerRatingDetail({ player: [] }).player, PLAYER_DEFAULT);
  const d = toPlayerRatingDetail({
    gameId: 'g1',
    rateable: true,
    player: { playerName: 'Faker', kills: 3 },
    averageRating: 4.2,
    ratingCount: 9,
    distribution: [{ rating: 5, count: 3 }],
    myRating: { ratingId: 1, rating: 4 },
    reviews: [{ nickname: 'a' }],
    page: 1,
    size: 20,
    totalElements: 41,
    totalPages: 3,
  });
  assert.equal(d.gameId, 'g1');
  assert.equal(d.rateable, true);
  assert.equal(d.player.playerName, 'Faker');
  assert.equal(d.player.kills, 3);
  assert.equal(d.averageRating, 4.2);
  assert.equal(d.ratingCount, 9);
  assert.equal(d.distribution[0]?.count, 3);
  assert.equal(d.myRating?.rating, 4);
  assert.equal(d.reviews[0]?.nickname, 'a');
  assert.deepEqual([d.page, d.size, d.totalElements, d.totalPages], [1, 20, 41, 3]);
});

test('toRatedMatch: 기본값과 날짜', () => {
  assert.deepEqual(toRatedMatch({}), {
    matchId: '',
    gameOrder: 0,
    leagueName: '',
    matchTitle: '',
    blueTeamCode: '',
    redTeamCode: '',
    matchDate: null,
  });
  assert.equal(toRatedMatch({ matchDate: '2026-12-07T00:00:00Z' }).matchDate?.toISOString(), '2026-12-07T00:00:00.000Z');
});

test('toMyReviewItem: 기본값, match 가 객체가 아니면 null', () => {
  assert.deepEqual(toMyReviewItem({}), {
    ratingId: 0,
    gameId: '',
    participantId: 0,
    playerId: 0,
    playerName: '',
    playerImageUrl: '',
    teamSide: '',
    role: '',
    championName: '',
    rating: 0,
    comment: null,
    createdAt: null,
    updatedAt: null,
    profileImageUrl: null,
    teamImageUrl: null,
    match: null,
  });
  assert.equal(toMyReviewItem({ match: 'x' }).match, null);
  assert.equal(toMyReviewItem({ match: { matchId: 'm' } }).match?.matchId, 'm');
});

test('toMyReviewPage: 객체가 아니면 던지고 빈 객체는 0 페이지', () => {
  assert.throws(() => toMyReviewPage(null), /MyReviewPage/);
  assert.deepEqual(toMyReviewPage({}), { ratings: [], page: 0, size: 0, totalElements: 0, totalPages: 0 });
  const p = toMyReviewPage({ ratings: [{ ratingId: 1 }], page: 2, size: 10, totalElements: 31, totalPages: 4 });
  assert.equal(p.ratings[0]?.ratingId, 1);
  assert.deepEqual([p.page, p.size, p.totalElements, p.totalPages], [2, 10, 31, 4]);
});

test('toGameRatings: 객체가 아니면 던지고, 빈 객체·내부 목록 매핑', () => {
  assert.throws(() => toGameRatings(null), /game-ratings/);
  assert.deepEqual(toGameRatings({}), { gameId: '', rateable: false, teams: [], players: [] });
  const g = toGameRatings({
    gameId: 'g',
    rateable: true,
    teams: [{}, { teamSide: 'Blue', teamName: 'T1', averageRating: 4, ratingCount: 3 }],
    players: [{}, { participantId: 1, playerId: 2, playerName: 'p', playerImageUrl: 'u', teamSide: 'Red', role: 'mid', championName: 'c', averageRating: 3, ratingCount: 2, myRating: 5 }],
  });
  assert.equal(g.gameId, 'g');
  assert.equal(g.rateable, true);
  assert.deepEqual(g.teams[0], { teamSide: '', teamName: '', averageRating: 0, ratingCount: 0 });
  assert.deepEqual(g.teams[1], { teamSide: 'Blue', teamName: 'T1', averageRating: 4, ratingCount: 3 });
  assert.deepEqual(g.players[0], {
    participantId: 0, playerId: 0, playerName: '', playerImageUrl: '', teamSide: '', role: '',
    championName: '', averageRating: 0, ratingCount: 0, myRating: 0,
  });
  assert.deepEqual(g.players[1], {
    participantId: 1, playerId: 2, playerName: 'p', playerImageUrl: 'u', teamSide: 'Red', role: 'mid',
    championName: 'c', averageRating: 3, ratingCount: 2, myRating: 5,
  });
});

test('toGameRatings: 미평가 myRating(null)은 0', () => {
  assert.equal(toGameRatings({ players: [{ myRating: null }] }).players[0]?.myRating, 0);
});
