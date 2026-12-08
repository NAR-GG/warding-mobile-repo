import assert from 'node:assert/strict';
import test from 'node:test';

import type { PlayerWorldsRating, PlayerWorldsReview } from 'warding-api';

import { toFanRating } from './feedSource';

const review = (n: number, over: Partial<PlayerWorldsReview> = {}): PlayerWorldsReview => ({
  ratingId: n,
  gameId: `g-${n}`,
  participantId: n,
  teamSide: 'Blue',
  rating: 5,
  comment: `c${n}`,
  opponentTeamCode: 'T1',
  stage: '스위스 3라운드',
  leagueName: null,
  createdAt: new Date('2026-12-07T01:00:00Z'),
  ...over,
});

const rating = (over: Partial<PlayerWorldsRating> = {}): PlayerWorldsRating => ({
  average: 4.2,
  count: 13,
  distribution: [
    { rating: 5, count: 8, percentage: 61.5 },
    { rating: 4, count: 3, percentage: 23.1 },
    { rating: 3, count: 0, percentage: 0 },
    { rating: 2, count: 0, percentage: 0 },
    { rating: 1, count: 2, percentage: 15.4 },
  ],
  reviews: [],
  reviewCount: 0,
  ...over,
});

test('응답이 없거나 평점 참여가 0 이면 null — 예시를 지어내지 않고 섹션을 숨긴다', () => {
  assert.equal(toFanRating(null), null);
  assert.equal(toFanRating(rating({ count: 0 })), null);
});

test('서버 값을 그대로 옮긴다: 평균·참여 수·분포(5→1)', () => {
  const r = toFanRating(rating());
  assert.equal(r?.average, 4.2);
  assert.equal(r?.voters, 13);
  assert.deepEqual(r?.distribution.map((d) => d.rating), [5, 4, 3, 2, 1]);
  assert.equal(r?.totalReviews, 0);
});

test('한줄평이 없으면 목록·링크가 비고 개수는 0', () => {
  const r = toFanRating(rating());
  assert.deepEqual(r?.reviews, []);
  assert.equal(r?.detail, null);
});

test('한줄평: 작성자 자리에 스테이지·상대를 쓰고, 앞의 3개만 싣는다', () => {
  const r = toFanRating(rating({ reviews: [1, 2, 3, 4].map((n) => review(n)), reviewCount: 9 }));
  assert.equal(r?.reviews.length, 3);
  assert.equal(r?.reviews[0]?.label, '스위스 3라운드 · vs T1');
  assert.equal(r?.totalReviews, 9);
});

test('라벨: 리그명이 있으면 맨 앞에 붙는다(전체 평점은 리그가 섞인다)', () => {
  const r = toFanRating(rating({ reviews: [review(1, { leagueName: 'LCK' }), review(2, { leagueName: 'LCK', stage: null })], reviewCount: 2 }));
  assert.deepEqual(r?.reviews.map((v) => v.label), ['LCK · 스위스 3라운드 · vs T1', 'LCK · vs T1']);
});

test('라벨: 스테이지만/상대만/둘 다 없음', () => {
  const r = toFanRating(
    rating({
      reviews: [
        review(1, { opponentTeamCode: null }),
        review(2, { stage: null }),
        review(3, { stage: null, opponentTeamCode: '' }),
      ],
      reviewCount: 3,
    }),
  );
  assert.deepEqual(r?.reviews.map((v) => v.label), ['스위스 3라운드', 'vs T1', null]);
});

test('링크: 가장 최근 한줄평 중 세트·참가자가 다 있는 첫 항목, participantId 0 도 값이다', () => {
  const r = toFanRating(
    rating({ reviews: [review(1, { participantId: null }), review(2, { gameId: 'g/2', participantId: 0 })], reviewCount: 2 }),
  );
  assert.deepEqual(r?.detail, { gameId: 'g/2', participantId: 0 });
  assert.equal(toFanRating(rating({ reviews: [review(1, { gameId: '' })], reviewCount: 1 }))?.detail, null);
});
