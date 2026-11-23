'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { usePref } from '@/shared/bridge';

import { monthGrid, monthOf, toWeekStart, weekRow, weekdayKeys } from '../lib/calendar';
import { MONTH_ROW_HEIGHT, WEEK_ROW_HEIGHT, visibleChips } from '../lib/collapse';
import { scheduleHref } from '../lib/href';

/** 칸에 그릴 경기 칩 하나 — 청팀·홍팀 코드. */
export type DayChip = { blue: string; red: string };

/**
 * 월 격자. 주 시작 요일이 **기기 로컬 설정**(`calendarWeekStart`)이라 SSR 이 모른다 —
 * 격자 계산·렌더만 클라이언트로 두고, 날짜별 경기 칩은 서버가 `chips` 로 넘긴다.
 *
 * `week` 면 [focus] 가 든 한 주만 그린다(네이티브의 주간 모드). 칸 높이(월간 56·주간 64)에서
 * 들어가는 칩 수는 네이티브 `CalendarMatchChipStack` 과 같은 계산이다([visibleChips]). 설정을 받기 전·실패
 * 시에는 네이티브 기본값(월요일)으로 그린다. 인접 달 날짜는 칩 없이 흐리게 그리고,
 * 누르면 그 달로 간다.
 */
export function CalendarGrid({
  month,
  selected,
  today,
  filterQs,
  chips,
  week,
  focus,
}: {
  month: string;
  selected: string | null;
  today: string;
  filterQs: string;
  chips: Record<string, DayChip[]>;
  week: boolean;
  /** 접었을 때 보여 줄 주의 기준 날짜. */
  focus: string;
}) {
  const t = useTranslations('schedule');
  const { value } = usePref('calendarWeekStart');
  const start = toWeekStart(value);
  const full = monthGrid(month, start);
  const cells = week ? weekRow(full, focus) : full;
  const rowHeight = week ? WEEK_ROW_HEIGHT : MONTH_ROW_HEIGHT;

  return (
    <div className={`sc-grid${week ? ' sc-grid--week' : ''}`} role="grid">
      {weekdayKeys(start).map((k) => (
        <span key={k} className="sc-grid__dow">
          {t(k)}
        </span>
      ))}
      <span className="sc-grid__rule" aria-hidden />
      {cells.map((cell, idx) => {
        const other = monthOf(cell) !== month;
        const list = other ? [] : (chips[cell] ?? []);
        const shown = visibleChips(list.length, rowHeight);
        return (
          <Link
            key={cell}
            className={
              'sc-day' +
              (cell === selected ? ' sc-day--on' : '') +
              (cell === today ? ' sc-day--today' : '') +
              (other ? ' sc-day--other' : '') +
              (idx % 7 === 6 ? ' sc-day--lastcol' : '') +
              (idx < 7 ? ' sc-day--firstrow' : '')
            }
            href={scheduleHref({ month: monthOf(cell), date: cell, filterQs })}
            replace
          >
            <span className="sc-day__num">{Number(cell.slice(8, 10))}</span>
            {list.slice(0, shown.chips).map((c, i) => (
              <span key={i} className="sc-mini">
                <span>{c.blue}</span>
                <i>VS</i>
                <span>{c.red}</span>
              </span>
            ))}
            {shown.dots ? <span className="sc-day__more" aria-hidden /> : null}
          </Link>
        );
      })}
    </div>
  );
}
