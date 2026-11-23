'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ScheduleMatch } from 'warding-api';

import { loadAlarmIdsAction, loadMoreAction } from '../api/actions';
import type { ListChunk } from '../api/load';
import type { ScheduleFilter } from '../lib/filter';
import {
  anchorIndex,
  appendGroups,
  groupByDate,
  orient,
  prependGroups,
} from '../lib/list';
import { isAlarmLeague } from '../lib/alarm';

import { MatchCard } from './MatchCard';

type Cursors = { next: string | null; prev: string | null; hasFuture: boolean; hasPast: boolean };

/** 화면 위·아래 끝의 이어 받기 방향. 최근순은 위가 미래, 아래가 과거다. */
const topDir = (sort: ScheduleFilter['sort']) => (sort === 0 ? 'future' : 'past');
const bottomDir = (sort: ScheduleFilter['sort']) => (sort === 0 ? 'past' : 'future');

/**
 * 일정 목록 — 위·아래로 끝없이 이어진다(Dart `MatchListView`).
 *
 * 첫 페이지는 서버가 그려 [initial] 로 넘기고, 이후는 서버 액션으로 이어 받는다. 상태는 늘
 * 과거→미래 오름차순 평면 배열로 들고 그릴 때만 방향을 바꾼다([orient]). 위쪽 끝에 붙일 때는
 * 보고 있던 자리가 밀리지 않게 높이 차이만큼 스크롤을 보정한다.
 *
 * 이 컴포넌트는 URL(달·날짜·필터)이 바뀌면 부모가 `key` 로 다시 만든다 — 상태를 새로 쌓는 편이
 * 이전 응답이 늦게 도착해 섞이는 경합을 막는다.
 */
export function MatchList({
  initial,
  filter,
  anchor,
  today,
  leagueName,
  alarmCodes,
  loggedIn,
  onToast,
  onUserScroll,
}: {
  /** 서버가 받은 첫 페이지. null 이면 조회 실패. */
  initial: ListChunk | null;
  filter: ScheduleFilter;
  anchor: string;
  today: string;
  leagueName: string | null;
  alarmCodes: readonly string[];
  loggedIn: boolean;
  onToast: (message: string) => void;
  /** 사용자가 목록을 밀 때(캘린더 접기·펴기용). */
  onUserScroll?: (dir: 'down' | 'up' | 'top') => void;
}) {
  const t = useTranslations('schedule');
  const [matches, setMatches] = useState<ScheduleMatch[]>(initial?.matches ?? []);
  const [cur, setCur] = useState<Cursors>({
    next: initial?.nextCursor ?? null,
    prev: initial?.prevCursor ?? null,
    hasFuture: initial?.hasFuture ?? false,
    hasPast: initial?.hasPast ?? false,
  });
  const failed = initial === null;
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [alarmIds, setAlarmIds] = useState<ReadonlySet<string> | null>(null);

  const box = useRef<HTMLDivElement>(null);
  const topEl = useRef<HTMLDivElement>(null);
  const bottomEl = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  /** 위쪽에 붙이기 전의 scrollHeight. 붙인 뒤 차이만큼 scrollTop 을 올린다. */
  const heightBefore = useRef<number | null>(null);
  const lastTop = useRef(0);

  const groups = useMemo(() => orient(groupByDate(matches), filter.sort), [matches, filter.sort]);
  const alarmSet = useMemo(() => new Set(alarmCodes), [alarmCodes]);

  // 구독 중인 경기 id 는 한 번만 받는다(카드마다 받지 않는다).
  useEffect(() => {
    if (!loggedIn) return;
    let alive = true;
    void loadAlarmIdsAction().then((ids) => {
      if (alive && ids !== null) setAlarmIds(new Set(ids));
    });
    return () => {
      alive = false;
    };
  }, [loggedIn]);

  // 처음 한 번: 앵커 날짜로 데려간다.
  useLayoutEffect(() => {
    const el = box.current;
    if (el === null) return;
    const i = anchorIndex(groups, anchor, filter.sort);
    const target = el.querySelector<HTMLElement>(`[data-group="${i}"]`);
    if (target !== null) el.scrollTop = target.offsetTop - el.offsetTop;
    lastTop.current = el.scrollTop;
    setReady(true);
    // 마운트 때 한 번만 — 이후 그룹이 늘어도 다시 끌고 가지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 위쪽에 붙인 뒤 보던 자리를 지킨다.
  useLayoutEffect(() => {
    const el = box.current;
    if (el === null || heightBefore.current === null) return;
    el.scrollTop += el.scrollHeight - heightBefore.current;
    lastTop.current = el.scrollTop;
    heightBefore.current = null;
  }, [matches]);

  const more = useCallback(
    async (dir: 'future' | 'past') => {
      if (busy.current || !ready) return;
      if (dir === 'future' ? !cur.hasFuture : !cur.hasPast) return;
      busy.current = true;
      setLoading(true);
      const isTop = dir === topDir(filter.sort);
      if (isTop) heightBefore.current = box.current?.scrollHeight ?? null;
      try {
        const r = await loadMoreAction({
          dir,
          filter,
          anchor,
          today,
          leagueName,
          nextCursor: cur.next,
          prevCursor: cur.prev,
        });
        if (!r.ok) {
          heightBefore.current = null;
          // 이어 받기 실패는 목록 사용을 막지 않는다 — 다음에 스크롤이 닿을 때 다시 받는다.
          return;
        }
        const c = r.chunk;
        setMatches((prev) => {
          const seen = new Set(prev.map((m) => m.matchId));
          const fresh = groupByDate(c.matches.filter((m) => !seen.has(m.matchId)));
          const base = groupByDate(prev);
          const merged = dir === 'future' ? appendGroups(base, fresh) : prependGroups(base, fresh);
          return merged.flatMap((g) => g.matches);
        });
        setCur((p) =>
          dir === 'future'
            ? { ...p, next: c.nextCursor, hasFuture: c.hasFuture }
            : { ...p, prev: c.prevCursor, hasPast: c.hasPast },
        );
      } finally {
        busy.current = false;
        setLoading(false);
      }
    },
    [ready, cur, filter, anchor, today, leagueName],
  );

  // 위·아래 끝 감시. 상태가 바뀌면(커서가 갱신되면) 다시 걸어 화면이 덜 찼을 때 이어 받는다.
  useEffect(() => {
    const root = box.current;
    if (root === null || !ready) return;
    const watch = (el: HTMLElement | null, dir: 'future' | 'past') => {
      if (el === null) return null;
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) void more(dir);
        },
        { root, rootMargin: '240px' },
      );
      io.observe(el);
      return io;
    };
    const a = watch(topEl.current, topDir(filter.sort));
    const b = watch(bottomEl.current, bottomDir(filter.sort));
    return () => {
      a?.disconnect();
      b?.disconnect();
    };
  }, [more, ready, filter.sort, matches.length]);

  function onScroll() {
    const el = box.current;
    if (el === null || onUserScroll === undefined) return;
    const y = el.scrollTop;
    if (y <= 1) onUserScroll('top');
    else if (y - lastTop.current > 12) onUserScroll('down');
    else if (lastTop.current - y > 12) onUserScroll('up');
    if (Math.abs(y - lastTop.current) > 12 || y <= 1) lastTop.current = y;
  }

  // 첫 페이지는 서버가 URL 로 받는다 — 다시 받으려면 문서를 새로 읽는 수밖에 없다.
  const retry = () => window.location.reload();

  const yearOf = (d: string) => d.slice(0, 4);
  const thisYear = yearOf(today);

  return (
    <div ref={box} className="sc-listbox" onScroll={onScroll}>
      <div ref={topEl} className="sc-sentinel" aria-hidden />
      {failed ? (
        <div className="sc-empty">
          <p>{t('loadFailed')}</p>
          <button type="button" className="sc-retry" onClick={retry}>
            {t('retry')}
          </button>
        </div>
      ) : groups.length === 0 ? (
        <p className="sc-empty">{loading ? t('loading') : t('noMatches')}</p>
      ) : (
        groups.map((g, i) => {
          const date = g.date;
          const text =
            date === null
              ? ''
              : yearOf(date) === thisYear
                ? t('monthDay', { month: Number(date.slice(5, 7)), day: Number(date.slice(8, 10)) })
                : t('yearMonthDay', {
                    year: Number(yearOf(date)),
                    month: Number(date.slice(5, 7)),
                    day: Number(date.slice(8, 10)),
                  });
          return (
            <section key={date ?? `none-${i}`} data-group={i} className="sc-group">
              <h2 className="sc-date">
                <span>{text}</span>
                {date === today ? <em>{t('today')}</em> : null}
                <hr />
              </h2>
              <ul className="sc-cards">
                {g.matches.map((m) => (
                  <MatchCard
                    key={m.matchId}
                    match={m}
                    showBell={isAlarmLeague(m.leagueInfo, alarmSet)}
                    loggedIn={loggedIn}
                    alarmOn={alarmIds === null ? null : alarmIds.has(m.matchId)}
                    alarmLabel={t('alarmBell')}
                    onToast={onToast}
                  />
                ))}
              </ul>
            </section>
          );
        })
      )}
      {loading ? <p className="sc-more">{t('loading')}</p> : null}
      <div ref={bottomEl} className="sc-sentinel" aria-hidden />
    </div>
  );
}
