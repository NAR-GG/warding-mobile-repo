'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MemberNotification } from 'warding-api';
import { FilterBar, FilterChip } from 'warding-ui';

import { loadNotificationsPage } from '../api/actions';

import { NotificationRow } from './NotificationRow';

/**
 * 알림 목록 + 무한 스크롤. 끝에서 300px 안에 들어오면 다음 페이지를 이어 받는다
 * (Dart `NotificationScreen` 의 `loadMore` 와 같다 — 마이 구독 피드와 같은 패턴).
 *
 * 이어받는 사이 새 알림이 쌓이면 서버 페이지가 한 칸씩 밀려 같은 건이 다시 내려올 수
 * 있어 id 로 거른다.
 */
type Kind = 'all' | 'communityComment' | 'communityLike' | 'communityReply';

const KINDS: readonly { key: Kind; label: string }[] = [
  { key: 'all', label: 'typeAll' },
  { key: 'communityComment', label: 'typeComment' },
  { key: 'communityLike', label: 'typeLike' },
  { key: 'communityReply', label: 'typeReply' },
];

export function NotificationList({
  initial,
  now,
  hasMore: initialHasMore,
}: {
  initial: MemberNotification[];
  now: Date;
  hasMore: boolean;
}) {
  const t = useTranslations('notifications');
  const [kind, setKind] = useState<Kind>('all');
  const [items, setItems] = useState(initial);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [page, setPage] = useState(0);
  const loading = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const shown = useMemo(() => (kind === 'all' ? items : items.filter((n) => n.type === kind)), [items, kind]);

  const loadMore = useCallback(async () => {
    if (loading.current || !hasMore) return;
    loading.current = true;
    try {
      // 실패해도 오류를 세우지 않는다 — 받아 둔 목록이 보이는 게 낫다.
      const next = await loadNotificationsPage(page + 1);
      if (next === null) return;
      const seen = new Set(itemsRef.current.map((n) => n.id));
      setItems((prev) => [...prev, ...next.notifications.filter((n) => !seen.has(n.id))]);
      setPage(next.page);
      setHasMore(next.page + 1 < next.totalPages);
    } finally {
      loading.current = false;
    }
  }, [hasMore, page]);

  useEffect(() => {
    const el = sentinel.current;
    if (el === null) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void loadMore();
      },
      { rootMargin: '300px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore, items.length]);

  return (
    <>
      <FilterBar>
        {KINDS.map((k) => (
          <FilterChip key={k.key} selected={kind === k.key} onClick={() => setKind(k.key)}>
            {t(k.label)}
          </FilterChip>
        ))}
      </FilterBar>
      {shown.length === 0 ? (
        <p className="noti-empty">{t('empty')}</p>
      ) : (
        <ul className="noti-list">
          {shown.map((n) => (
            <NotificationRow key={n.id} notification={n} now={now} />
          ))}
        </ul>
      )}
      {hasMore ? <div ref={sentinel} aria-hidden="true" style={{ height: 1 }} /> : null}
    </>
  );
}
