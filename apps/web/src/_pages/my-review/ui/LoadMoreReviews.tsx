'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { loadMoreReviews } from '../api/loadMoreReviews';

/**
 * 내 평점 무한 스크롤 — 바닥 근처(200px)에 닿으면 다음 쪽을 당긴다(Dart `my_review_screen` 의
 * 스크롤 리스너와 같은 임계). 실패하면 자동 재시도 대신 다시 시도 버튼을 준다.
 */
export function LoadMoreReviews({ lastDate }: { lastDate: string | null }) {
  const t = useTranslations('myReview');
  const [pages, setPages] = useState<ReactNode[]>([]);
  const [next, setNext] = useState(1);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const last = useRef(lastDate);
  const sentinel = useRef<HTMLDivElement>(null);

  const state = useRef({ next, done, pending, failed });
  state.current = { next, done, pending, failed };

  async function load() {
    const s = state.current;
    if (s.done || s.pending || s.failed) return;
    setPending(true);
    const r = await loadMoreReviews(s.next, last.current);
    setPending(false);
    if (r === null) {
      setFailed(true);
      return;
    }
    last.current = r.lastDate;
    setPages((p) => [...p, r.items]);
    setNext(s.next + 1);
    if (!r.hasNext) setDone(true);
  }

  useEffect(() => {
    const el = sentinel.current;
    if (el === null) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void load();
      },
      { rootMargin: '200px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
    // 상태는 ref 로 읽는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      {pages}
      {done ? null : (
        <div ref={sentinel} className="post-more">
          {failed ? (
            <button
              type="button"
              className="post-more__button"
              onClick={() => {
                setFailed(false);
                state.current.failed = false;
                void load();
              }}
            >
              {t('retry')}
            </button>
          ) : (
            <span className="post-more__loading">{pending ? t('loading') : ''}</span>
          )}
        </div>
      )}
    </>
  );
}
