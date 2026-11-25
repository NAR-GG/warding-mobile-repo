'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { PlayerReview } from 'warding-api';

import { CircularProgress } from '@/shared/ui';

import { loadReviewsAction } from '../api/actions';
import { MoreChevron } from './MoreChevron';
import { ReviewRow } from './ReviewRow';

/** 바닥까지 이 거리 안쪽이면 다음 장을 당긴다(Dart `_loadMoreThreshold`). */
const SCROLL_MARGIN = '300px';

/**
 * 월즈 한줄평 — 앞 6건은 SSR 로 오고, 바닥 300px 안쪽으로 오면 서버 페이지를
 * 이어 받는다(Dart `loadMoreReviews`).
 *
 * **첫 호출은 0 페이지로 목록을 통째로 바꾼다** — 앞 6건은 미리보기일 뿐이고
 * 0 페이지(20건)가 그걸 포함한다. 그 뒤로는 이어 붙인다.
 */
export function ReviewList({
  playerId,
  initial,
  totalCount,
  children,
}: {
  playerId: number;
  initial: PlayerReview[];
  /** 한줄평 전체 개수. 미리보기보다 많을 때만 이어 받는다. */
  totalCount: number;
  /** 카드 맨 위에 올 평점 요약(분포). 한줄평과 한 카드 안에 있다. */
  children?: ReactNode;
}) {
  const t = useTranslations('player');
  const [all, setAll] = useState<PlayerReview[] | null>(null);
  const [hasNext, setHasNext] = useState(true);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  // **동기 가드.** `loading` 상태는 다음 렌더에야 바뀌어서, 그 사이 옵저버 콜백이
  // 두 번 오면 같은 페이지를 두 번 받아 이어 붙인다(Dart `reviewsLoading` 과 같은 역할).
  const inFlight = useRef(false);
  const pageRef = useRef(-1);

  const shown = all ?? initial;
  const canLoad = !loading && !failed && (all === null ? totalCount > initial.length : hasNext);

  const loadMore = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    try {
      const next = pageRef.current + 1;
      const r = await loadReviewsAction(playerId, next);
      if (r === null) {
        setFailed(true);
      } else {
        pageRef.current = next;
        setAll((prev) => (next === 0 ? r.reviews : [...(prev ?? []), ...r.reviews]));
        setHasNext(r.hasNext);
      }
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, [playerId]);

  useEffect(() => {
    const el = sentinel.current;
    if (el === null || !canLoad) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void loadMore();
      },
      { rootMargin: SCROLL_MARGIN },
    );
    io.observe(el);
    return () => io.disconnect();
    // 한 번 이어 받고 나면 sentinel 이 아직 화면 안이어도 다시 걸리게 `all` 을 의존에 둔다.
  }, [canLoad, loadMore, all]);

  return (
    <>
      {/* 요약 + 한줄평 줄만 카드 안이다. 이어 받는 스피너·다시 시도는 카드 **밖**(Dart `NarCard` 아래). */}
      <div className="pl-card">
        {children}
        {shown.map((r, i) => (
          <ReviewRow key={r.ratingId ?? `i${i}`} review={r} />
        ))}
      </div>
      {failed ? (
        <button
          type="button"
          className="pl-more pl-more--solo"
          onClick={() => {
            setFailed(false);
          }}
        >
          {t('retry')}
          <MoreChevron />
        </button>
      ) : canLoad || loading ? (
        <div ref={sentinel} className="pl-loader">
          <CircularProgress size={20} label={t('loading')} />
        </div>
      ) : null}
    </>
  );
}
