'use server';

import { fetchGameRatings, fetchPlayerRatingDetail } from 'warding-api/server';
import type { Review } from 'warding-api';

import { readAuthToken } from '@/shared/auth/index.server';

const validId = (s: unknown): s is string => typeof s === 'string' && /^[0-9]+$/.test(s);

/**
 * 다음 한줄평 페이지 — 네이티브 `loadMoreReviews`(`page: current.page + 1`).
 * 실패하면 null — 네이티브도 조용히 무시한다(다음 스크롤에 다시 시도).
 */
export async function loadMoreReviewsAction(
  gameId: string,
  participantId: number,
  page: number,
): Promise<{ reviews: Review[]; hasMore: boolean } | null> {
  if (!validId(gameId) || !Number.isInteger(participantId) || !Number.isInteger(page) || page < 1) return null;
  const token = await readAuthToken();
  const r = await fetchPlayerRatingDetail(
    { gameId, participantId, page },
    token === null ? { cache: 'no-store' as const } : { token, cache: 'no-store' as const },
  );
  if (!r.ok) return null;
  return { reviews: r.value.reviews, hasMore: r.value.page + 1 < r.value.totalPages };
}

/**
 * 세트 전환 — 네이티브 `selectSet`: 그 세트의 평점 목록에서 같은 `playerId` 의
 * `participantId` 를 찾는다. 기록이 없으면 `noRecord`, 요청이 실패하면 `failed`.
 */
export async function selectSetAction(
  gameId: string,
  playerId: number,
): Promise<{ kind: 'ok'; participantId: number } | { kind: 'noRecord' } | { kind: 'failed' }> {
  if (!validId(gameId) || !Number.isInteger(playerId)) return { kind: 'failed' };
  const token = await readAuthToken();
  const r = await fetchGameRatings(gameId, token === null ? { cache: 'no-store' as const } : { token, cache: 'no-store' as const });
  if (!r.ok) return { kind: 'failed' };
  const p = r.value.players.find((x) => x.playerId === playerId);
  return p === undefined ? { kind: 'noRecord' } : { kind: 'ok', participantId: p.participantId };
}
