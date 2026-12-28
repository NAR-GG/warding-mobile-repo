'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Review } from 'warding-api';

import { timeAgoLocalized, useUtcOffset } from '@/shared/lib';
import { Avatar } from '@/widgets/review-card';
import { ReviewSection, ReviewTile } from '@/widgets/review-list';

import { loadMoreReviewsAction } from '../api/ratingActions';

/** 네이티브 `_scrollController` 가 끝에서 200px 안에 들어오면 다음 페이지를 받는다. */
const LOAD_MORE_MARGIN = 200;
/** `Scrollable.ensureVisible(duration: 300ms, alignment: 0.1)`. */
const SCROLL_MS = 300;
const SCROLL_ALIGN = 0.1;

/**
 * 평점·코멘트 — Flutter `player_comment_section.dart` 의 웹 구현.
 *
 * 수치는 Dart 와 맞춘다 — 헤더 상하 16, '평점·코멘트' 14/w600,
 * '총 N개' 14/w400, 타일 상하 16 + **하단 `narLine2` 구분선**, gap 8,
 * 양옆 19.5.
 *
 * **카드 배경이 없다.** 내 리뷰 카드(`review-card`)는 `narDark600` 배경을
 * 깔지만 이쪽은 구분선으로만 나눈다 — 네이티브가 그렇다.
 *
 * **무한 스크롤이다.** 네이티브 `loadMoreReviews` 처럼 끝에서 200px 안에 들어오면 다음
 * 페이지를 이어 붙이고, '총 N개' 는 **지금까지 받은 개수**다(`comments.length`).
 * `highlightId` 가 있으면 그 한줄평이 목록에 나타났을 때 **한 번만** 화면 위쪽 10% 위치로
 * 300ms 동안 스크롤한다(다음 페이지에서 찾아져도 같다).
 */
export function ReviewList({
  gameId,
  participantId,
  initialReviews,
  hasMore: initialHasMore,
  highlightId,
}: {
  gameId: string;
  participantId: number;
  initialReviews: Review[];
  hasMore: boolean;
  highlightId: number | null;
}) {
  const t = useTranslations('playerRating');
  const utcOffset = useUtcOffset();
  const [reviews, setReviews] = useState(initialReviews);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const page = useRef(0);
  const loading = useRef(false);
  const scrolled = useRef(false);
  const sentinel = useRef<HTMLLIElement>(null);

  const loadMore = useCallback(async () => {
    if (loading.current) return;
    loading.current = true;
    const next = await loadMoreReviewsAction(gameId, participantId, page.current + 1);
    loading.current = false;
    if (next === null) return; // 네이티브도 조용히 넘어간다 — 다음 스크롤에 다시 시도한다.
    page.current += 1;
    setReviews((cur) => [...cur, ...next.reviews]);
    setHasMore(next.hasMore);
  }, [gameId, participantId]);

  // 끝에서 200px 안이면 다음 페이지. 센티널이 화면에 남아 있으면 계속 이어 받는다.
  useEffect(() => {
    const el = sentinel.current;
    if (el === null || !hasMore) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void loadMore();
      },
      { rootMargin: `0px 0px ${LOAD_MORE_MARGIN}px 0px` },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, loadMore, reviews.length]);

  // 강조할 한줄평으로 한 번만 스크롤.
  useEffect(() => {
    if (highlightId === null || scrolled.current) return;
    const el = document.getElementById(`rating-${highlightId}`);
    if (el === null) return;
    scrolled.current = true;
    const safeTop = parseFloat(getComputedStyle(document.documentElement).paddingTop) || 0;
    const target = Math.max(0, el.getBoundingClientRect().top + window.scrollY - (window.innerHeight * SCROLL_ALIGN + safeTop));
    const from = window.scrollY;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / SCROLL_MS);
      window.scrollTo(0, from + (target - from) * k);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [highlightId, reviews]);

  return (
    <ReviewSection
      title={t('sectionTitle')}
      countLabel={t('total', { count: reviews.length })}
      empty={reviews.length === 0 ? t('noReviews') : null}
    >
      {reviews.map((r) => (
        <ReviewTile
          key={r.ratingId}
          id={`rating-${r.ratingId}`}
          nickname={r.nickname}
          avatar={<Avatar url={r.profileImageUrl} size={32} />}
          teamImageUrl={r.teamImageUrl || null}
          time={r.createdAt ? { iso: r.createdAt.toISOString(), label: timeAgoLocalized(r.createdAt, t, undefined, utcOffset) } : null}
          rating={r.rating}
          starLabel={t('starLabel', { rating: r.rating })}
          text={r.comment}
          highlighted={r.ratingId === highlightId}
        />
      ))}
      {hasMore ? <li ref={sentinel} aria-hidden="true" className="comment-sentinel" /> : null}
    </ReviewSection>
  );
}
