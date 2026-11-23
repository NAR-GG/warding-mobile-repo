'use client';

import Link from 'next/link';

import { usePref } from '@/shared/bridge';

import { monthGrid, monthOf, toWeekStart, weekdayLabels } from '../lib/calendar';
import { scheduleHref } from '../lib/href';

/**
 * 월 격자. 주 시작 요일이 **기기 로컬 설정**(`calendarWeekStart`)이라 SSR 이 모른다 —
 * 격자 계산·렌더만 클라이언트로 두고, 경기 있는 날 집합은 서버가 `counts` 로 넘긴다.
 * (카드 목록까지 클라이언트로 올리면 SSR 이득이 사라져 가장 좁은 경계로 잡았다.)
 *
 * 설정을 받기 전·실패 시에는 네이티브 기본값(월요일)으로 그린다. 일요일 사용자는
 * 첫 렌더 직후 한 번 바뀐다. 인접 달 날짜는 점 없이 흐리게 그리고, 누르면 그 달로 간다.
 */
export function CalendarGrid({
  month,
  selected,
  today,
  league,
  counts,
}: {
  month: string;
  selected: string;
  today: string;
  league: string;
  counts: Record<string, number>;
}) {
  const { value } = usePref('calendarWeekStart');
  const start = toWeekStart(value);

  return (
    <div className="sc-grid" role="grid">
      {weekdayLabels(start).map((w) => (
        <span key={w} className="sc-grid__dow">
          {w}
        </span>
      ))}
      {monthGrid(month, start).map((cell) => {
        const other = monthOf(cell) !== month;
        return (
          <Link
            key={cell}
            className={
              'sc-day' +
              (cell === selected ? ' sc-day--on' : '') +
              (cell === today ? ' sc-day--today' : '') +
              (other ? ' sc-day--other' : '')
            }
            href={scheduleHref({ month: monthOf(cell), date: cell, league })}
            replace
          >
            <span>{Number(cell.slice(8, 10))}</span>
            {!other && (counts[cell] ?? 0) > 0 ? <span className="sc-day__dot" /> : <span />}
          </Link>
        );
      })}
    </div>
  );
}
