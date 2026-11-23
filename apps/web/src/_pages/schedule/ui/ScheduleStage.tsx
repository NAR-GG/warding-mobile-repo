'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { FilterTeam } from 'warding-api';

import { usePref } from '@/shared/bridge';

import type { ListChunk } from '../api/load';
import { shiftMonth } from '../lib/calendar';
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

  const [collapsed, setCollapsed] = useState(false);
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
    router.replace(scheduleHref({ month, filterQs: filterQuery(next) }));
  }

  const hasActiveFilter =
    filter.league !== defaults.league || filter.teams.length > 0 || filter.season !== defaults.season;

  const onUserScroll = useCallback((dir: 'down' | 'up' | 'top') => {
    // 내리면 접고, 맨 위에 닿으면 편다. 조금 올렸다고 펴지는 않는다(보던 자리가 밀린다).
    if (dir === 'down') setCollapsed(true);
    if (dir === 'top') setCollapsed(false);
  }, []);

  return (
    <SpoilerScope>
      <main className="sc sc--stage">
        <ScheduleHeader
          trailing={
            <button
              type="button"
              className={`sc-filterbtn${hasActiveFilter ? ' sc-filterbtn--on' : ''}`}
              onClick={() => setFilterOpen(true)}
            >
              {t('filter')}
            </button>
          }
        />

        <div className="sc-month">
          <Link
            className="sc-month__nav"
            href={scheduleHref({ month: shiftMonth(month, -1), filterQs })}
            replace
            aria-label={t('prevMonth')}
          >
            ‹
          </Link>
          <button type="button" className="sc-month__label" onClick={() => setPickerOpen(true)}>
            {month.replace('-', '.')}
          </button>
          <Link
            className="sc-month__nav"
            href={scheduleHref({ month: shiftMonth(month, 1), filterQs })}
            replace
            aria-label={t('nextMonth')}
          >
            ›
          </Link>
          <SpoilerToggle />
        </div>

        <CalendarGrid
          month={month}
          selected={selected}
          today={today}
          filterQs={filterQs}
          chips={chips}
          collapsed={collapsed}
          focus={selected ?? (today.startsWith(month) ? today : `${month}-01`)}
        />
        <button
          type="button"
          className={`sc-handle${collapsed ? ' sc-handle--collapsed' : ''}`}
          aria-label={t('calendarToggle')}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed((c) => !c)}
        >
          <span aria-hidden />
        </button>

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
          month={month}
          onPick={(m) => {
            setPickerOpen(false);
            router.replace(scheduleHref({ month: m, filterQs }));
          }}
        />
      </main>
    </SpoilerScope>
  );
}
