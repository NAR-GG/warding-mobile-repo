'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FilterTeam } from 'warding-api';

import { usePref } from '@/shared/bridge';

import type { ListChunk } from '../api/load';
import { loadCalendarChipsAction } from '../api/actions';
import { addDays, monthOf, shiftMonth } from '../lib/calendar';
import { collapseStep, type CalendarMode } from '../lib/collapse';
import { ALL_LEAGUES, alignSeason, filterQuery, parseSavedFilter, sameFilter, serializeFilter, type ScheduleFilter } from '../lib/filter';
import { scheduleHref } from '../lib/href';

import { CalendarGrid, type DayChip, type MyTeam } from './CalendarGrid';
import { FilterSheet } from './FilterSheet';
import { MatchList, type SeasonAction } from './MatchList';
import { ScheduleHeader } from './ScheduleHeader';
import { SpoilerScope } from './SpoilerScope';
import { SpoilerToggle } from './SpoilerToggle';

type League = { code: string; name: string };

const TOAST_MS = 2000;

/**
 * 다시 마운트되는 화면에 넘기는 값 — URL 이 바뀌면 화면이 통째로 다시 만들어져(`SchedulePage` 의 `key`)
 * 컴포넌트 상태로는 못 넘긴다. 다음 마운트가 한 번 읽고 지운다.
 * - `followListOnMount`: 시즌 버튼으로 넘어왔다 — 캘린더가 고른 달(빈 12월 등)에 머물지 않고 목록을 따라간다.
 * - `modeOnMount`: 펼친 월간에서 해를 넘겼다 — 다시 만들어진 화면도 월간으로 시작한다(기본은 주간).
 */
let followListOnMount = false;
let modeOnMount: CalendarMode = 'week';

/**
 * 일정의 클라이언트 경계 — 캘린더(접기·월 이동)·목록·필터 시트·월 선택·토스트를 묶는다.
 *
 * 서버가 URL(달·날짜·필터)로 첫 화면을 그려 넘기고, 이 컴포넌트는 URL 이 바뀔 때마다 부모가
 * `key` 로 다시 만든다. 필터는 **기기 저장값**(네이티브 `match_list_filter` 와 같은 형식)이라
 * SSR 이 모른다 — URL 에 필터가 없으면(탭으로 처음 들어옴) 마운트 뒤에 저장값을 읽어 URL 로
 * 되살린다. 저장값이 기본값이면 아무 일도 없다.
 */
export function ScheduleStage({
  month,
  selected,
  today,
  anchor,
  filter,
  defaults,
  explicit,
  openFilter,
  leagues,
  leagueName,
  teams,
  seasonYears,
  alarmCodes,
  chips,
  initial,
  loggedIn,
  myTeam,
}: {
  month: string;
  selected: string | null;
  today: string;
  anchor: string;
  filter: ScheduleFilter;
  defaults: ScheduleFilter;
  /** URL 에 필터 파라미터가 있었는가. 없으면 저장값을 되살린다. */
  explicit: boolean;
  openFilter?: boolean;
  leagues: League[];
  leagueName: string | null;
  teams: FilterTeam[];
  seasonYears: number[];
  alarmCodes: string[];
  chips: Record<string, DayChip[]>;
  initial: ListChunk | null;
  loggedIn: boolean;
  /** 내 팀(응원팀). 비회원·미설정이면 null. */
  myTeam: MyTeam | null;
}) {
  const t = useTranslations('schedule');
  const router = useRouter();
  const pref = usePref('matchListFilter');
  const saveChain = useRef<Promise<void>>(Promise.resolve());
  const filterQs = filterQuery(filter);

  // 기본은 주간 한 줄이다(목업 v3). 월간은 월 라벨·손잡이로 그 자리에서 편다.
  const [mode, setMode] = useState<CalendarMode>(() => modeOnMount);
  const modeRef = useRef<CalendarMode>(mode);
  const accRef = useRef(0);

  // 캘린더 높이 — 월간(6줄)·주간(1줄)을 **하나의 height 전환**으로 잇는다(네이티브 AnimatedSize).
  // 전에는 grid-template-rows 1fr↔0fr 만 전환해서 월간↔주간은 높이가 한 프레임에 바뀌고 아래 목록이
  // 292px 튀었다(측정). 안쪽 내용의 자연 높이를 재서 px 로 넣고, CSS transition 이 사이를 채운다.
  const calRef = useRef<HTMLDivElement>(null);
  const calInnerRef = useRef<HTMLDivElement>(null);
  const syncCalHeight = useCallback(() => {
    const wrap = calRef.current;
    const inner = calInnerRef.current;
    if (wrap === null || inner === null) return;
    const h = inner.getBoundingClientRect().height;
    wrap.style.height = `${h}px`;
  }, []);

  // 캘린더가 보는 달·선택·주 기준 날짜. 처음엔 URL 의 값이고, 목록을 스크롤하면 따라간다.
  const initialFocus = selected ?? (today.startsWith(month) ? today : `${month}-01`);
  const [displayMonth, setDisplayMonth] = useState(month);
  const displayMonthRef = useRef(month);
  const [weekFocus, setWeekFocus] = useState(initialFocus);
  const weekFocusRef = useRef(initialFocus);

  const changeMode = useCallback((next: CalendarMode) => {
    modeRef.current = next;
    accRef.current = 0;
    // 주간으로 접힐 때 월간 동안 따라간 기준 날짜로 바로 그려지게 한다
    // (월간 중에는 setWeekFocus 를 부르지 않고 ref 만 갱신한다).
    if (next === 'week') setWeekFocus(weekFocusRef.current);
    setMode(next);
  }, []);
  /** 월 라벨·손잡이 — 월간 ↔ 주간. 월간은 보는 날짜의 달을 편다. */
  const toggleMode = useCallback(() => {
    if (modeRef.current === 'week') {
      setWeekFocus(weekFocusRef.current);
      changeMode('month');
    } else {
      changeMode('week');
    }
  }, [changeMode]);
  const [chipCache, setChipCache] = useState<Record<string, Record<string, DayChip[]>>>({
    [month]: chips,
  });
  /** 사용자가 방금 고른 달이다 — 목록이 다른 달 경기를 보여 줘도 캘린더는 여기 머문다. */
  const [followList] = useState(() => followListOnMount);
  const pickedByUser = useRef(!followList);
  useEffect(() => {
    followListOnMount = false;
    modeOnMount = 'week';
  }, []);

  // 모드·달·주가 바뀌어 내용 높이가 달라지면 px 로 다시 넣는다(layout effect 라 페인트 전이다).
  // 주 시작 요일 설정이 늦게 도착해 줄 수가 바뀌는 경우처럼 코드 밖의 크기 변화는 ResizeObserver 가 잡는다.
  useLayoutEffect(syncCalHeight, [syncCalHeight, mode, displayMonth, weekFocus]);
  useEffect(() => {
    const inner = calInnerRef.current;
    if (inner === null || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(syncCalHeight);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [syncCalHeight]);
  const [filterOpen, setFilterOpen] = useState(openFilter === true);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restored = useRef(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);
  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );

  // 처음 들어왔으면 저장된 필터를 되살린다(한 번만).
  useEffect(() => {
    if (explicit || restored.current) return;
    if (pref.value === null && !pref.error) return;
    restored.current = true;
    if (pref.error) return;
    const saved = parseSavedFilter(pref.value, {
      leagues,
      seasonYears,
      thisYear: Number(today.slice(0, 4)),
    });
    // 시즌은 보는 달의 연도를 따르므로(`alignSeason`) 저장된 시즌만 다른 것은 되살릴 게 없다.
    if (saved !== null && !sameFilter(alignSeason(saved, month, seasonYears), filter)) {
      router.replace(scheduleHref({ month, filterQs: filterQuery(saved) }));
    }
  }, [explicit, pref.value, pref.error, leagues, seasonYears, today, filter, month, router]);

  function apply(next: ScheduleFilter) {
    setFilterOpen(false);
    // 저장값 복원이 아직 안 끝났어도 사용자의 선택이 우선이다 — 뒤늦게 복원이
    // 새 선택을 덮지 않게 막는다.
    restored.current = true;
    // 저장은 기다리지 않는다 — 실패해도 이번 조회는 그대로 적용된다. 다만 빠르게
    // 연속으로 저장해도 마지막 선택이 마지막에 쓰이도록 줄을 세운다.
    const value = serializeFilter(next, leagues);
    saveChain.current = saveChain.current.then(() => pref.save(value)).then(() => undefined);
    // 시즌을 바꿨으면 캘린더도 그 해 같은 달로 간다 — 시즌은 보는 달의 연도를 따른다.
    const month = Number(displayMonth.slice(0, 4)) === next.season ? displayMonth : `${next.season}${displayMonth.slice(4)}`;
    router.replace(scheduleHref({ month, filterQs: filterQuery(next) }));
  }

  /** 주간 스와이프로 고른 주 — 이 동안은 목록 위치가 캘린더를 끌고 가지 않는다. */
  const weekPinned = useRef(false);
  const [jumpTo, setJumpTo] = useState<{ from: string; to: string; seq: number } | null>(null);

  /** 캘린더가 보는 날짜를 옮긴다 — 강조·주간 기준·헤더 달이 함께 간다. */
  const moveFocus = useCallback((date: string) => {
    weekFocusRef.current = date;
    setWeekFocus(date);
    if (monthOf(date) !== displayMonthRef.current) {
      displayMonthRef.current = monthOf(date);
      setDisplayMonth(monthOf(date));
    }
  }, []);

  /** 해를 넘기는 이동이면 그 해 시즌으로 다시 받는다(시즌 = 보는 달의 연도). 넘겼으면 true. */
  const crossSeason = useCallback(
    (date: string, opts: { month: string; date?: string; mode: CalendarMode }) => {
      const year = Number(date.slice(0, 4));
      if (year === filter.season || !seasonYears.includes(year)) return false;
      modeOnMount = opts.mode;
      router.replace(
        scheduleHref({
          month: opts.month,
          ...(opts.date === undefined ? {} : { date: opts.date }),
          filterQs: filterQuery(alignSeason(filter, date, seasonYears)),
        }),
      );
      return true;
    },
    [filter, seasonYears, router],
  );

  /**
   * 캘린더를 손가락으로 밀어 넘겼다(네이티브 월 `PageView`·주 `ScheduleWeekCalendar`). 화면을 다시 받지 않고
   * 캘린더만 옮긴 뒤 목록을 그 주·그 달의 첫 경기로 스크롤한다 — 네이티브 #426 과 같고, 연속으로 밀어도
   * 서버 왕복과 경합하지 않는다. 그 범위에 경기가 없으면 목록은 그대로다. 해를 넘길 때만 다시 받는다.
   */
  const onShift = useCallback(
    (dir: 1 | -1, cells: readonly string[]) => {
      const week = modeRef.current === 'week';
      const next = week ? addDays(weekFocusRef.current, dir * 7) : `${shiftMonth(displayMonthRef.current, dir)}-01`;
      moveFocus(next);
      if (crossSeason(next, { month: monthOf(next), date: week ? next : undefined, mode: modeRef.current })) return;
      // 목록이 그 범위로 따라올 때까지(또는 사용자가 다시 밀 때까지) 목록 위치가 캘린더를 끌고 가지 않는다.
      weekPinned.current = true;
      const from = week ? (cells[0] ?? next) : next;
      const to = week ? (cells[cells.length - 1] ?? next) : `${monthOf(next)}-31`;
      setJumpTo((j) => ({ from, to, seq: (j?.seq ?? 0) + 1 }));
    },
    [moveFocus, crossSeason],
  );

  /** 날짜 칸을 눌렀다 — 그 날짜(경기가 없으면 그 뒤 첫 경기)로 목록을 데려가고 주간으로 접는다(목업 v3). */
  const onPick = useCallback(
    (date: string) => {
      moveFocus(date);
      if (crossSeason(date, { month: monthOf(date), date, mode: 'week' })) return;
      weekPinned.current = true;
      if (modeRef.current === 'month') changeMode('week');
      setJumpTo((j) => ({ from: date, to: '9999-12-31', seq: (j?.seq ?? 0) + 1 }));
    },
    [moveFocus, crossSeason, changeMode],
  );

  // 헤더 필터 버튼의 테두리는 **캘린더** 필터 상태다(네이티브 `_viewModel.hasActiveFilter`).
  // 버튼이 여는 것은 목록 필터지만 테두리는 거기에 반응하지 않는다 — 캘린더 필터는 위젯
  // 딥링크로만 바뀌고, 웹에는 그 입구가 없어 늘 꺼져 있다.
  const hasActiveFilter = false;

  // 따라간 달의 칩이 없으면 받아 온다(URL·목록은 그대로 둔다). 캘린더는 목록 필터와 무관하게
  // 전체 리그다(위 주석).
  // 스와이프로 끌 때 옆 페이지에도 칩이 보이게 앞뒤 달까지 받아 둔다.
  const chipsLoading = useRef(new Set<string>());
  useEffect(() => {
    for (const m of [displayMonth, shiftMonth(displayMonth, -1), shiftMonth(displayMonth, 1)]) {
      if (chipCache[m] !== undefined || chipsLoading.current.has(m)) continue;
      chipsLoading.current.add(m);
      void loadCalendarChipsAction({ month: m, league: ALL_LEAGUES, teamIds: [] }).then((r) => {
        chipsLoading.current.delete(m);
        setChipCache((prev) => ({ ...prev, [m]: r ?? {} }));
      });
    }
  }, [displayMonth, chipCache]);

  /** 접힘은 **사용자가 민 스크롤만** 센다(네이티브 `_handleListScroll`). */
  const onUserScroll = useCallback(
    (delta: number) => {
      const r = collapseStep({ mode: modeRef.current, acc: accRef.current }, delta);
      accRef.current = r.acc;
      if (r.mode !== modeRef.current) changeMode(r.mode);
    },
    [changeMode],
  );

  const onUserScrollStart = useCallback(() => {
    // 새 터치마다 누적을 새로 센다(네이티브는 ScrollEnd 에서 0 으로 되돌렸다). 전에는 남은 양이
    // 다음 스크롤로 넘어가, 조금씩 나눠 내려도 합이 문턱을 넘으면 캘린더가 갑자기 접혔다.
    accRef.current = 0;
    // 목록을 직접 밀기 시작하면 '고른 달' 고정을 푼다 — 이제부터는 보는 위치를 따라간다.
    pickedByUser.current = false;
    weekPinned.current = false;
  }, []);

  /**
   * 시즌 이동은 목록 끝·빈 화면의 버튼으로만 한다. 전에는 목록 끝까지 밀면 시즌 필터를 몰래 바꿔 다음 시즌으로
   * 넘겼는데, 그 리그의 다음 시즌 경기가 아직 없으면(예: WORLDS 2027) 빈 목록에 갇혔고 필터가 왜 바뀌었는지도
   * 알 수 없었다. `edge` 는 그 시즌의 어느 끝으로 들어가는가(1월·12월).
   */
  const goSeason = useCallback(
    (season: number, edge: 'start' | 'end') => {
      followListOnMount = true;
      router.replace(
        scheduleHref({ month: `${season}-${edge === 'start' ? '01' : '12'}`, filterQs: filterQuery({ ...filter, season }) }),
      );
    },
    [filter, router],
  );
  const seasonAction = (season: number, edge: 'start' | 'end', label: string, note?: string): SeasonAction | null =>
    seasonYears.includes(season) ? { label, ...(note === undefined ? {} : { note }), onClick: () => goSeason(season, edge) } : null;
  // 목록 아래 끝 — 최근순이면 과거 쪽이라 이전 시즌, 아니면 미래 쪽이라 다음 시즌.
  const endAction =
    filter.sort === 0
      ? seasonAction(filter.season - 1, 'end', t('seeSeason', { season: filter.season - 1 }))
      : seasonAction(filter.season + 1, 'start', t('seeSeason', { season: filter.season + 1 }), t('seasonEnd', { season: filter.season }));
  // 빈 목록 — 이 시즌·필터에 경기가 없다(예: 아직 안 열린 다음 시즌). '오늘 이후' 는 지난 시즌으로 가도 비므로 두지 않는다.
  const emptyAction =
    filter.sort === 2 ? null : seasonAction(filter.season - 1, 'end', t('backToSeason', { season: filter.season - 1 }));

  /** 목록 맨 위 날짜로 캘린더를 맞춘다(네이티브 `_followListDate`). */
  const onVisibleDate = useCallback((date: string) => {
    // 주간 스와이프로 고른 주를 지킨다 — 목록을 그 주로 데려가는 스크롤도 여기를 지나간다.
    if (weekPinned.current) return;
    // 경기 없는 달로 넘겨도 목록엔 다른 달 내용이 남는다 — 그 달에서 도로 끌려 나오지 않게 하는 것은
    // 아래 `pickedByUser` 다. 전에는 "경기 없는 달이면 따라가지 않는다" 를 따로 걸었는데, 사용자가 목록을
    // 직접 밀어도 풀리지 않아 비시즌(이번 달에 경기 없음)에는 목록을 몇 달 거슬러 올라가도 캘린더가
    // 이번 달에 박혀 있었다.
    if (monthOf(date) !== displayMonthRef.current) {
      // 사용자가 방금 고른 달이면 그대로 둔다(그 달에 경기가 없어 목록이 다음 달을 보여 주는 경우).
      if (pickedByUser.current) return;
      displayMonthRef.current = monthOf(date);
      setDisplayMonth(monthOf(date));
    }

    // 강조(고른 날)와 주는 목록 맨 위 날짜를 따라간다(목업 v3). 펼친 월간 동안은 기준만 조용히 갱신한다.
    weekFocusRef.current = date;
    if (modeRef.current === 'week') setWeekFocus(date);
  }, []);
  return (
    <SpoilerScope>
      <main className="sc sc--stage">
        <ScheduleHeader
          monthLabel={displayMonth.replace('-', '.')}
          open={mode === 'month'}
          onMonthTap={toggleMode}
          onFilterTap={() => setFilterOpen(true)}
          filterActive={hasActiveFilter}
        />

        <div
          ref={calRef}
          className="sc-calwrap"
        >
          <div ref={calInnerRef} className="sc-calwrap__inner">
            <CalendarGrid
              month={displayMonth}
              selected={weekFocus}
              today={today}
              chipsByMonth={chipCache}
              week={mode === 'week'}
              focus={weekFocus}
              myTeam={myTeam}
              onPick={onPick}
              onShift={onShift}
            />
            <button
              type="button"
              className="sc-handle"
              aria-label={t('calendarToggle')}
              aria-expanded={mode === 'month'}
              onClick={toggleMode}
            >
              <i />
            </button>
          </div>
        </div>

        <MatchList
          initial={initial}
          filter={filter}
          anchor={anchor}
          today={today}
          leagueName={leagueName}
          alarmCodes={alarmCodes}
          loggedIn={loggedIn}
          onToast={showToast}
          onUserScroll={onUserScroll}
          onUserScrollStart={onUserScrollStart}
          onVisibleDate={onVisibleDate}
          endAction={endAction}
          emptyAction={emptyAction}
          jumpTo={jumpTo}
          myTeamCode={myTeam?.code ?? null}
        />

        {toast !== null ? (
          <p className="sc-toast" role="status">
            {toast}
          </p>
        ) : null}

        <FilterSheet
          open={filterOpen}
          onClose={() => setFilterOpen(false)}
          filter={filter}
          defaults={defaults}
          leagues={leagues}
          teams={teams}
          seasonYears={seasonYears}
          onApply={apply}
        />
      </main>
    </SpoilerScope>
  );
}
