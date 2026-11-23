'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { FilterTeam } from 'warding-api';

import { usePref } from '@/shared/bridge';

import type { ListChunk } from '../api/load';
import { loadCalendarChipsAction } from '../api/actions';
import { monthOf, shiftMonth, weekRow, monthGrid } from '../lib/calendar';
import { collapseStep, type CalendarMode } from '../lib/collapse';
import { filterQuery, parseSavedFilter, sameFilter, serializeFilter, type ScheduleFilter } from '../lib/filter';
import { scheduleHref } from '../lib/href';

import { CalendarGrid, type DayChip } from './CalendarGrid';
import { FilterSheet } from './FilterSheet';
import { MatchList } from './MatchList';
import { MonthPickerSheet } from './MonthPickerSheet';
import { ScheduleHeader } from './ScheduleHeader';
import { SpoilerScope } from './SpoilerScope';
import { SpoilerToggle } from './SpoilerToggle';

type League = { code: string; name: string };

const TOAST_MS = 2200;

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
  leagues,
  leagueName,
  teams,
  seasonYears,
  alarmCodes,
  chips,
  initial,
  loggedIn,
}: {
  month: string;
  selected: string | null;
  today: string;
  anchor: string;
  filter: ScheduleFilter;
  defaults: ScheduleFilter;
  /** URL 에 필터 파라미터가 있었는가. 없으면 저장값을 되살린다. */
  explicit: boolean;
  leagues: League[];
  leagueName: string | null;
  teams: FilterTeam[];
  seasonYears: number[];
  alarmCodes: string[];
  chips: Record<string, DayChip[]>;
  initial: ListChunk | null;
  loggedIn: boolean;
}) {
  const t = useTranslations('schedule');
  const router = useRouter();
  const pref = usePref('matchListFilter');
  const saveChain = useRef<Promise<void>>(Promise.resolve());
  const filterQs = filterQuery(filter);

  const [mode, setMode] = useState<CalendarMode>('month');
  const modeRef = useRef<CalendarMode>('month');
  const accRef = useRef(0);
  const changeMode = useCallback((next: CalendarMode) => {
    modeRef.current = next;
    accRef.current = 0;
    setMode(next);
  }, []);

  // 캘린더가 보는 달·선택·주 기준 날짜. 처음엔 URL 의 값이고, 목록을 스크롤하면 따라간다.
  const initialFocus = selected ?? (today.startsWith(month) ? today : `${month}-01`);
  const [displayMonth, setDisplayMonth] = useState(month);
  const displayMonthRef = useRef(month);
  const [pickedSelected, setPickedSelected] = useState<string | null>(selected);
  const [weekFocus, setWeekFocus] = useState(initialFocus);
  const weekFocusRef = useRef(initialFocus);
  const [chipCache, setChipCache] = useState<Record<string, Record<string, DayChip[]>>>({
    [month]: chips,
  });
  const chipCacheRef = useRef(chipCache);
  chipCacheRef.current = chipCache;
  /** 사용자가 방금 고른 달이다 — 목록이 다른 달 경기를 보여 줘도 캘린더는 여기 머문다. */
  const pickedByUser = useRef(true);
  const [filterOpen, setFilterOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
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
    if (saved !== null && !sameFilter(saved, filter)) {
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
    router.replace(scheduleHref({ month: displayMonth, filterQs: filterQuery(next) }));
  }

  // 달력을 좌우로 쓸면 달이 넘어간다(네이티브 월 페이저). 목록 스크롤과 섞이지 않게 가로가
  // 세로의 1.5배를 넘고 50px 이상일 때만 센다.
  const swipeAt = useRef<{ x: number; y: number } | null>(null);
  const onSwipeStart = (e: React.TouchEvent) => {
    const t0 = e.touches[0];
    swipeAt.current = t0 ? { x: t0.clientX, y: t0.clientY } : null;
  };
  const onSwipeEnd = (e: React.TouchEvent) => {
    const from = swipeAt.current;
    swipeAt.current = null;
    const t1 = e.changedTouches[0];
    if (from === null || !t1) return;
    const dx = t1.clientX - from.x;
    const dy = t1.clientY - from.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    router.replace(scheduleHref({ month: shiftMonth(displayMonth, dx < 0 ? 1 : -1), filterQs }));
  };

  const hasActiveFilter =
    filter.league !== defaults.league || filter.teams.length > 0 || filter.season !== defaults.season;

  // 따라간 달의 칩이 없으면 받아 온다(URL·목록은 그대로 둔다).
  const teamIds = teams.filter((tm) => filter.teams.includes(tm.teamName)).map((tm) => tm.teamId);
  useEffect(() => {
    if (chipCache[displayMonth] !== undefined) return;
    let alive = true;
    void loadCalendarChipsAction({ month: displayMonth, league: filter.league, teamIds }).then((r) => {
      if (alive) setChipCache((prev) => ({ ...prev, [displayMonth]: r ?? {} }));
    });
    return () => {
      alive = false;
    };
    // teamIds 는 렌더마다 새 배열이라 의존성에서 뺀다 — 필터가 바뀌면 부모가 key 로 다시 만든다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayMonth, chipCache, filter.league]);

  /** 접힘은 **사용자가 민 스크롤만** 센다(네이티브 `_handleListScroll`). */
  const onUserScroll = useCallback(
    (delta: number, atTop: boolean) => {
      const r = collapseStep({ mode: modeRef.current, acc: accRef.current }, delta, atTop);
      accRef.current = r.acc;
      if (r.mode !== modeRef.current) changeMode(r.mode);
    },
    [changeMode],
  );

  const onUserScrollStart = useCallback(() => {
    // 목록을 직접 밀기 시작하면 '고른 달' 고정을 푼다 — 이제부터는 보는 위치를 따라간다.
    pickedByUser.current = false;
  }, []);

  /** 목록 맨 위 날짜로 캘린더를 맞춘다(네이티브 `_followListDate`). */
  const onVisibleDate = useCallback((date: string) => {
    // 경기 없는 달을 보고 있으면 따라가지 않는다 — 목록엔 이전 달 내용이 남아 있어
    // 따라가면 방금 넘긴 달에서 도로 끌려 나온다.
    const shown = chipCacheRef.current[displayMonthRef.current];
    if (shown !== undefined && Object.values(shown).every((d) => d.length === 0)) return;

    if (monthOf(date) !== displayMonthRef.current) {
      // 사용자가 방금 고른 달이면 그대로 둔다(그 달에 경기가 없어 목록이 다음 달을 보여 주는 경우).
      if (pickedByUser.current) return;
      displayMonthRef.current = monthOf(date);
      setDisplayMonth(monthOf(date));
      // 달이 바뀌면 선택 강조는 더 이상 보이는 범위가 아니다.
      setPickedSelected(null);
    }

    // 고른 날짜의 주를 벗어나도록 스크롤했으면 선택 강조를 놓는다.
    setPickedSelected((sel) => {
      if (sel === null) return sel;
      const grid = monthGrid(displayMonthRef.current);
      return weekRow(grid, sel).includes(date) ? sel : null;
    });

    // 주간 줄이 안 보이는 동안은 기준 날짜만 조용히 갱신하고, 보일 때만 다시 그린다.
    weekFocusRef.current = date;
    if (modeRef.current === 'week') setWeekFocus(date);
  }, []);
  return (
    <SpoilerScope>
      <main className="sc sc--stage">
        <ScheduleHeader
          monthLabel={displayMonth.replace('-', '.')}
          onMonthTap={() => setPickerOpen(true)}
          onFilterTap={() => setFilterOpen(true)}
          filterActive={hasActiveFilter}
        />

        <div
          className={`sc-calwrap${mode === 'hidden' ? ' sc-calwrap--hidden' : ''}`}
          onTouchStart={onSwipeStart}
          onTouchEnd={onSwipeEnd}
        >
          <div className="sc-calwrap__inner">
            <CalendarGrid
              month={displayMonth}
              selected={pickedSelected ?? today}
              today={today}
              filterQs={filterQs}
              chips={chipCache[displayMonth] ?? {}}
              week={mode === 'week'}
              focus={mode === 'week' ? weekFocus : weekFocusRef.current}
            />
            <button
              type="button"
              className={`sc-handle${mode === 'week' ? ' sc-handle--collapsed' : ''}`}
              aria-label={t('calendarToggle')}
              aria-expanded={mode === 'month'}
              onClick={() => {
                // 월간으로 펴는 길은 손잡이뿐이다. 월간 ↔ 주간을 뒤집는다.
                if (mode === 'week') setWeekFocus(weekFocusRef.current);
                changeMode(modeRef.current === 'month' ? 'week' : 'month');
              }}
            >
              <img src="/icons/chevron-down.svg" alt="" />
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
        <MonthPickerSheet
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          month={displayMonth}
          onPick={(m) => {
            setPickerOpen(false);
            router.replace(scheduleHref({ month: m, filterQs }));
          }}
        />
      </main>
    </SpoilerScope>
  );
}
