'use server';

import { hasMore } from 'warding-api';
import { fetchMyRatings } from 'warding-api/server';
import type { ReactNode } from 'react';

import { readAuthToken } from '@/shared/auth/index.server';
import { ReviewCard } from '@/widgets/review-card';

import { readUtcOffset } from '@/shared/lib/index.server';

import { dateKey, groupByDate } from '../lib/groupByDate';

export type MoreReviews = {
  items: ReactNode;
  /** 이어받은 마지막 항목의 날짜 키 — 다음 쪽이 같은 날짜면 헤더를 또 달지 않는다. */
  lastDate: string | null;
  hasNext: boolean;
};

/**
 * 내 평점 다음 쪽(`page` 기반 — 내 활동의 커서와 다르다). 카드는 서버에서 그려 넘긴다.
 *
 * Dart 는 쪽을 이어 받아도 **날짜 그룹을 합친다**(`grouped`). 첫 그룹이 앞 쪽의 마지막 그룹과
 * 같은 날짜면 헤더 없이 이어 붙인다.
 */
export async function loadMoreReviews(page: number, lastDate: string | null): Promise<MoreReviews | null> {
  const token = await readAuthToken();
  if (token === null) return null;

  const result = await fetchMyRatings({ page }, { token, cache: 'no-store' });
  if (!result.ok) return null;

  const utcOffset = await readUtcOffset();
  const groups = [...groupByDate(result.value.ratings, utcOffset)];

  const items = groups.map(([date, list], i) => (
    <section key={`${page}-${date}`}>
      {i === 0 && date === lastDate ? null : <h2 className="review-date">{date}</h2>}
      <ul className="review-list">
        {list.map((item) => (
          <ReviewCard key={item.ratingId} item={item} utcOffset={utcOffset} />
        ))}
      </ul>
    </section>
  ));

  const last = result.value.ratings[result.value.ratings.length - 1];
  return {
    items,
    lastDate: last === undefined ? lastDate : dateKey(last.createdAt, utcOffset),
    hasNext: hasMore(result.value),
  };
}
