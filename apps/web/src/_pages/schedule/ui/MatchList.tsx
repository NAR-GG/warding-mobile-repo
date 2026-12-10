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

import { LeagueHeader, leagueRuns } from './LeagueHeader';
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
  onUserScrollStart,
  onVisibleDate,
  onReachEnd,
  onReachStart,
  jumpTo,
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
  /**
   * 사용자가 목록을 밀 때 움직인 양(`delta`, 아래로 +)과 맨 위 여부 — 캘린더 접기·펴기용.
   * 코드가 거는 스크롤(처음 위치 잡기·위쪽에 붙일 때의 보정)은 보내지 않는다.
   */
  onUserScroll?: (delta: number, atTop: boolean) => void;
  /** 사용자가 목록을 밀기 시작했을 때(네이티브 `ScrollStartNotification` 의 dragDetails). */
  onUserScrollStart?: () => void;
  /** 목록 맨 위에 보이는 날짜가 바뀔 때(캘린더가 따라가는 용도). */
  onVisibleDate?: (date: string) => void;
  /** 사용자가 이어 받을 데이터가 더 없는 맨 아래까지 밀었을 때(최근순이 아닐 때만 — 그때 아래가 미래다). */
  onReachEnd?: () => void;
  /** 사용자가 이어 받을 과거가 더 없는 맨 위에서 더 올렸을 때(오래된 순일 때만 — 그때 위가 과거다). */
  onReachStart?: () => void;
  /** 이 날짜 범위(`from`~`to`)의 첫 날짜 그룹으로 목록을 데려간다. `seq` 가 바뀔 때마다 한 번. 범위에 경기가 없으면 그대로 둔다. */
  jumpTo?: { from: string; to: string; seq: number } | null;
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
  /** 사용자가 직접 미는 중인가 — 터치·휠로 시작하고 스크롤이 멎으면 끝난다. */
  const userScrolling = useRef(false);
  /** 손가락이 화면에 닿아 있는가. 닿은 채 멈춰도 같은 스크롤이다. */
  const touching = useRef(false);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastVisible = useRef<string | null>(null);
  const reachedEnd = useRef(false);
  const reachedStart = useRef(false);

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
    const i = anchorIndex(groups, anchor, filter.sort, anchor === today);
    const target = el.querySelector<HTMLElement>(`[data-group="${i}"]`);
    if (target !== null) {
      // offsetTop 은 offsetParent 기준이라 박스가 위치 지정 요소가 아니면 어긋난다 — 화면 좌표 차로 잰다.
      el.scrollTop += target.getBoundingClientRect().top - el.getBoundingClientRect().top;
    }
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

  // 주간 캘린더를 밀어 고른 주로 목록을 데려간다(네이티브 `scrollToDate`). 아직 안 받은 쪽이면 그쪽 끝으로
  // 데려가 이어 받기를 깨우고, 받아 오면(groups 변경) 다시 찾는다. 요청(seq)마다 한 번 끝낸다.
  const jumpDone = useRef<number | null>(null);
  useEffect(() => {
    const el = box.current;
    if (jumpTo == null || el === null || !ready || jumpDone.current === jumpTo.seq) return;
    const i = groups.findIndex((g) => g.date !== null && g.date >= jumpTo.from && g.date <= jumpTo.to);
    const target = i < 0 ? null : el.querySelector<HTMLElement>(`[data-group="${i}"]`);
    if (target !== null) {
      jumpDone.current = jumpTo.seq;
      el.scrollTo({ top: el.scrollTop + target.getBoundingClientRect().top - el.getBoundingClientRect().top, behavior: 'smooth' });
      return;
    }
    const dates = groups.flatMap((g) => (g.date === null ? [] : [g.date])).sort();
    const first = dates[0];
    const last = dates[dates.length - 1];
    const toFuture = last !== undefined && jumpTo.from > last && cur.hasFuture;
    const toPast = first !== undefined && jumpTo.to < first && cur.hasPast;
    // 받은 것이 (팀 필터 등으로) 비었는데 더 받을 것이 있으면 기다린다 — 이어 받으면 다시 찾는다.
    if (dates.length === 0 && (cur.hasFuture || cur.hasPast)) return;
    if (!toFuture && !toPast) {
      // 그 주엔 경기가 없다(받은 범위 안의 빈 주이거나 더 받을 것이 없다) — 목록은 그대로 둔다.
      jumpDone.current = jumpTo.seq;
      return;
    }
    // 화면 아래쪽 끝 = 최근순이면 과거, 아니면 미래(`bottomDir`).
    const toBottom = toFuture === (filter.sort !== 0);
    el.scrollTo({ top: toBottom ? el.scrollHeight : 0, behavior: 'smooth' });
  }, [jumpTo, ready, groups, cur.hasFuture, cur.hasPast, filter.sort]);

  /** 사용자가 목록을 직접 밀면 진행 중인 점프(이어 받는 중)를 버린다 — 받아 온 뒤 사용자 위치를 덮지 않게. */
  function cancelJump() {
    if (jumpTo != null) jumpDone.current = jumpTo.seq;
  }

  /**
   * 터치가 시작됐다 — 이후 멎을 때까지의 스크롤을 사용자 것으로 본다(손을 뗀 뒤 미끄러짐 포함).
   * **터치마다** 시작을 알린다: 직전 미끄러짐이 아직 추적 중(180ms 안)이어도 새 터치는 새 스크롤이다.
   */
  function beginUserScroll() {
    cancelJump();
    onUserScrollStart?.();
    userScrolling.current = true;
    touching.current = true;
    if (idleTimer.current !== null) clearTimeout(idleTimer.current);
  }
  /** 손을 뗐다 — 미끄러짐이 끝나 스크롤 이벤트가 더 안 오면 사용자 스크롤을 끝낸다. */
  function endTouch() {
    touching.current = false;
    endUserScrollSoon();
  }
  /** 스크롤 이벤트가 더 안 오면 사용자 스크롤을 끝낸다. 손을 댄 동안에는 멈춰 있어도 끝내지 않는다. */
  function endUserScrollSoon() {
    if (touching.current) return;
    if (idleTimer.current !== null) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      userScrolling.current = false;
    }, 180);
  }
  useEffect(
    () => () => {
      if (idleTimer.current !== null) clearTimeout(idleTimer.current);
    },
    [],
  );

  function onScroll() {
    const el = box.current;
    if (el === null) return;
    const y = el.scrollTop;
    const delta = y - lastTop.current;
    lastTop.current = y;

    if (userScrolling.current) {
      // 미끄러지는 동안에도 이벤트가 이어지므로 멎는 시점을 다시 잰다.
      endUserScrollSoon();
      onUserScroll?.(delta, y <= 1);
    }

    if (
      onReachEnd !== undefined &&
      userScrolling.current &&
      !reachedEnd.current &&
      !busy.current &&
      ready &&
      !failed &&
      filter.sort !== 0 &&
      !cur.hasFuture &&
      el.scrollTop + el.clientHeight >= el.scrollHeight - 2
    ) {
      reachedEnd.current = true;
      onReachEnd();
    }

    if (
      onReachStart !== undefined &&
      userScrolling.current &&
      !reachedStart.current &&
      !busy.current &&
      ready &&
      !failed &&
      filter.sort === 1 &&
      !cur.hasPast &&
      // iOS 는 맨 위에서 더 당기면 고무줄처럼 음수로 간다. 안드로이드는 위로 미끄러져 0 에 닿을 때다.
      delta < 0 &&
      y <= 0
    ) {
      reachedStart.current = true;
      onReachStart();
    }

    // 맨 위에 보이는 날짜 — 첫 그룹 중 아래쪽이 화면 위 끝을 넘은 것.
    if (onVisibleDate !== undefined) {
      const top = el.getBoundingClientRect().top;
      const groupsEl = el.querySelectorAll<HTMLElement>('[data-group]');
      for (const g of groupsEl) {
        if (g.getBoundingClientRect().bottom > top + 8) {
          const idx = Number(g.dataset.group);
          const date = groups[idx]?.date ?? null;
          if (date !== null && date !== lastVisible.current) {
            lastVisible.current = date;
            onVisibleDate(date);
          }
          break;
        }
      }
    }
  }

  // 첫 페이지는 서버가 URL 로 받는다 — 다시 받으려면 문서를 새로 읽는 수밖에 없다.
  const retry = () => window.location.reload();

  const yearOf = (d: string) => d.slice(0, 4);

  return (
    <div
      ref={box}
      className="sc-listbox"
      onScroll={onScroll}
      onTouchStart={beginUserScroll}
      onTouchEnd={endTouch}
      onTouchCancel={endTouch}
      onWheel={() => {
        // 휠은 한 칸마다 이벤트가 와서 칸마다 새 스크롤로 치지 않는다 — 멎은 뒤에만 다음 스크롤이다.
        if (!userScrolling.current) {
          cancelJump();
          onUserScrollStart?.();
        }
        userScrolling.current = true;
        endUserScrollSoon();
      }}
    >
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
          // 네이티브는 연도가 같아도 항상 'yyyy년 M월 d일' 이다(`_formatDate`).
          const text =
            date === null
              ? ''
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
              {leagueRuns(g.matches).map((run, ri) => (
                <div key={`${run.league}-${ri}`}>
                  <LeagueHeader name={run.league} />
                  <ul className="sc-cards">
                    {run.matches.map((m) => (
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
                </div>
              ))}
            </section>
          );
        })
      )}
      {loading ? <p className="sc-more">{t('loading')}</p> : null}
      <div ref={bottomEl} className="sc-sentinel" aria-hidden />
    </div>
  );
}
