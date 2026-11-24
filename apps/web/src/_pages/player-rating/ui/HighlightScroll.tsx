'use client';

import { useEffect } from 'react';

/**
 * 홈 한줄평 타일에서 들어왔을 때 그 한줄평으로 한 번 스크롤한다 — 네이티브
 * `_maybeScrollToHighlight`(`Scrollable.ensureVisible`, 300ms, alignment 0.1)와 같다.
 * 목록에 그 평점이 없으면 아무 일도 없다.
 */
export function HighlightScroll({ ratingId }: { ratingId: string }) {
  useEffect(() => {
    const el = document.querySelector(`[data-rating-id="${ratingId}"]`);
    if (el === null) return;
    const top = el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.1;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }, [ratingId]);
  return null;
}
