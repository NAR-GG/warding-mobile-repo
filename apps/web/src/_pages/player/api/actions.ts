'use server';

import { fetchPlayerWorldsReviews } from 'warding-api/server';
import type { PlayerReview } from 'warding-api';

import { readAuthToken } from '@/shared/auth/index.server';

export type ReviewsPage = { reviews: PlayerReview[]; hasNext: boolean };

/**
 * 월즈 한줄평 한 페이지. 스크롤이 바닥에 닿으면 클라이언트가 부른다.
 *
 * 비회원 조회가 열려 있어 토큰이 없어도 된다. 토큰이 있으면 `mine` 류가
 * 달라질 수 있어 캐시하지 않는다. 실패는 null 이고 화면이 '다시 시도' 를
 * 그린다(Dart `reviewsFailed`).
 */
export async function loadReviewsAction(
  playerId: number,
  page: number,
): Promise<ReviewsPage | null> {
  const token = await readAuthToken();
  const r = await fetchPlayerWorldsReviews(
    playerId,
    { page },
    token === null ? { revalidate: 30 } : { token, cache: 'no-store' },
  );
  return r.ok ? { reviews: r.value.reviews, hasNext: r.value.hasNext } : null;
}
