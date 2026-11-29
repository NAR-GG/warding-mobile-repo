import type { RatingDistribution, Review } from 'warding-api';
import { fetchPlayerRatingDetail, fetchRecentRatings } from 'warding-api/server';

/**
 * 피드 탭의 팬 평점 데이터 소스 경계.
 *
 * **실데이터 우선, 없으면 예시.** 선수 단위 평점 요약 엔드포인트는 없다. 대신 이미 있는 API 두 개를 이어
 * 쓴다 — 최근 평점 목록(`GET /api/mobile/ratings/recent`, 전체 선수 최신순)에서 이 선수의 가장 최근
 * 세트(`gameId`·`participantId`)를 찾고, 그 세트의 평점 상세(`fetchPlayerRatingDetail`)에서 평균·분포·한줄평을
 * 받는다. **범위는 "최근 한 세트"** 이고(`scope` 에 담는다), 최근 목록(50건)에 이 선수가 없으면 **예시 데이터**
 * (`sample`)로 떨어진다. `source` 로 어느 쪽인지 구분한다 — 예시는 링크가 없다.
 *
 * 뉴스는 이 소스에서 뺐다 — 선수 단위 뉴스 엔드포인트는 없지만 홈 뉴스(`fetchHomeNews`)의 제목에서 선수 이름을
 * 찾는 방식으로 실데이터를 쓴다(`FeedTab`). 일치하는 기사가 없으면 섹션을 숨긴다(예시 기사를 지어내지 않는다).
 */
export type FanRating = {
  source: 'live' | 'sample';
  average: number;
  /** 범위 설명(라이브: 세트 설명은 호출부 번역, 예시: 고정 문구). 라이브면 null — 호출부가 번역한다. */
  scope: string | null;
  voters: number;
  /** 5점 → 1점. */
  distribution: RatingDistribution[];
  reviews: Review[];
  totalReviews: number;
  /** 라이브일 때만 — 평점 상세로 가는 링크. */
  detail: { gameId: string; participantId: number } | null;
};

export interface FeedSource {
  fanRating(playerId: number): Promise<FanRating | null>;
}

const SAMPLE_REVIEWS: Review[] = [
  { comment: '라인전부터 폼이 좋았다. 오늘 경기 최고', rating: 5 },
  { comment: '한타 이니시 각 보는 게 좋아졌음', rating: 4 },
].map((r, i) => ({
  ratingId: -(i + 1),
  nickname: '팬',
  profileImageUrl: null,
  teamImageUrl: null,
  rating: r.rating,
  comment: r.comment,
  mine: false,
  createdAt: null,
  updatedAt: null,
}));

/** 예시 데이터 — 백엔드가 선수 단위 요약을 주기 전까지(최근 목록에 선수가 없을 때) 쓴다. */
export const sampleFanRating: FanRating = {
  source: 'sample',
  average: 4.2,
  scope: '월즈 3경기',
  voters: 1920,
  distribution: [
    { rating: 5, count: 998, percentage: 52 },
    { rating: 4, count: 595, percentage: 31 },
    { rating: 3, count: 192, percentage: 10 },
    { rating: 2, count: 96, percentage: 5 },
    { rating: 1, count: 39, percentage: 2 },
  ],
  reviews: SAMPLE_REVIEWS,
  totalReviews: 214,
  detail: null,
};

/** 최근 목록에서 이 선수의 가장 최근 세트를 찾아 그 평점 상세로 요약을 만든다. 못 찾거나 실패하면 null. */
async function liveFanRating(playerId: number): Promise<FanRating | null> {
  const recent = await fetchRecentRatings({ size: 50 }, { revalidate: 60 });
  if (!recent.ok) return null;
  const hit = recent.value.find((r) => r.playerId === playerId && r.gameId !== null && r.participantId !== null);
  if (hit === undefined || hit.gameId === null || hit.participantId === null) return null;
  const { gameId, participantId } = hit;
  const detail = await fetchPlayerRatingDetail({ gameId, participantId, size: 3 }, { revalidate: 60 });
  if (!detail.ok || detail.value.ratingCount === 0) return null;
  const d = detail.value;
  return {
    source: 'live',
    average: d.averageRating,
    scope: null,
    voters: d.ratingCount,
    distribution: d.distribution,
    reviews: d.reviews.slice(0, 3),
    totalReviews: d.totalElements,
    detail: { gameId, participantId },
  };
}

export const feedSource: FeedSource = {
  fanRating: async (playerId) => (await liveFanRating(playerId)) ?? sampleFanRating,
};
