'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

import { usePref } from '@/shared/bridge';

import { CalendarPager, skipNextSlide } from './CalendarPager';

import { addDays, monthGrid, monthOf, shiftMonth, toWeekStart, weekRow, weekdayKeys } from '../lib/calendar';
import { MONTH_ROW_HEIGHT, WEEK_ROW_HEIGHT, visibleChips } from '../lib/collapse';
import { scheduleHref } from '../lib/href';
import { swipeCommit } from '../lib/swipe';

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
  chipsByMonth,
  week,
  focus,
  onShift,
}: {
  month: string;
  selected: string | null;
  today: string;
  filterQs: string;
  /** 달별 경기 칩. 이웃 페이지(이전·다음 달/주)도 여기서 읽는다. */
  chipsByMonth: Record<string, Record<string, DayChip[]>>;
  week: boolean;
  /** 접었을 때 보여 줄 주의 기준 날짜. */
  focus: string;
  /** 손가락으로 밀어 넘겼다 — 1: 다음, -1: 이전. `cells` 는 넘어간 페이지의 날짜들이다. */
  onShift?: (dir: 1 | -1, cells: readonly string[]) => void;
}) {
  const t = useTranslations('schedule');
  const locale = useLocale();
  const { value } = usePref('calendarWeekStart');
  const start = toWeekStart(value);
  const rowHeight = week ? WEEK_ROW_HEIGHT : MONTH_ROW_HEIGHT;

  /** [offset] 페이지(0: 지금, ±1: 이웃)의 기준 달과 칸. 주간은 기준 날짜의 달 격자에서 그 주를 뽑는다. */
  const cellsAt = (offset: number) => {
    if (!week) {
      const m = shiftMonth(month, offset);
      return { pageMonth: m, cells: monthGrid(m, start) };
    }
    const f = addDays(focus, offset * 7);
    return { pageMonth: monthOf(f), cells: weekRow(monthGrid(monthOf(f), start), f) };
  };

  const grid = (pageMonth: string, cells: readonly string[]) => (
    <div className={`sc-grid${week ? ' sc-grid--week' : ''}`} role="grid">
      {weekdayKeys(start).map((k) => (
        <span key={k} className="sc-grid__dow">
          {t(k)}
        </span>
      ))}
      <span className="sc-grid__rule" aria-hidden />
      {cells.map((cell, idx) => {
        // 주간은 두 달에 걸친 주도 칸마다 제 달의 칩을 그린다(네이티브 `ScheduleWeekCalendar`).
        const other = !week && monthOf(cell) !== pageMonth;
        const list = other ? [] : (chipsByMonth[monthOf(cell)]?.[cell] ?? []);
        const shown = visibleChips(list.length, rowHeight);
        return (
          <Link
            key={cell}
            className={
              'sc-day' +
              (cell === selected ? ' sc-day--on' : '') +
              (cell === today ? ' sc-day--today' : '') +
              (!week && cell === today ? ' sc-day--badge' : '') +
              (other ? ' sc-day--other' : '') +
              (idx % 7 === 6 ? ' sc-day--lastcol' : '') +
              (idx < 7 ? ' sc-day--firstrow' : '')
            }
            href={scheduleHref({ month: monthOf(cell), date: cell, filterQs })}
            replace
          >
            {/* 오늘 배지 — 네이티브 `CalendarTodayBadge`(월간만): 4초 뒤 300ms 동안 사라진다. 오늘 칸 왼쪽 세로선에
                배지 폭(30)만큼 왼쪽, 윗 선 위로 24 띄운다(첫 열·첫 행이면 0 으로 막는다). */}
            {!week && cell === today ? (
              <img
                className={`sc-today${idx % 7 === 0 ? ' sc-today--firstcol' : ''}${idx < 7 ? ' sc-today--firstrow' : ''}`}
                src={locale === 'ko' ? '/icons/today-ko.svg' : '/icons/today-en.svg'}
                alt=""
                aria-hidden
              />
            ) : null}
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

  const cur = cellsAt(0);
  const prev = cellsAt(-1);
  const next = cellsAt(1);
  const swipe = usePageSwipe((dir) => {
    // 이미 손가락으로 밀어 넘겼으니 페이저의 정착 슬라이드는 건너뛴다.
    skipNextSlide();
    onShift?.(dir, (dir === 1 ? next : prev).cells);
  });

  // 월 ↔ 주를 가로지르는 이동은 슬라이드 없이 바뀌고(AnimatedSize 가 높이를 잇는다), 같은 모드 안에서
  // 한 달(월간)·두 주(주간) 이내만 미끄러진다 — 네이티브 `ScheduleCalendar`/`ScheduleWeekCalendar`.
  // 그 바깥에 이전·다음 페이지를 양옆에 깔아 두고 손가락을 따라 끈다(네이티브 `PageView`).
  return (
    <div className="sc-swipe" {...(onShift === undefined ? {} : swipe.handlers)}>
      <div className={`sc-swipe__track${swipe.settling ? ' sc-swipe__track--settle' : ''}`} style={swipe.style} {...swipe.trackHandlers}>
        <div className="sc-swipe__pane sc-swipe__pane--prev" aria-hidden inert>
          {grid(prev.pageMonth, prev.cells)}
        </div>
        <CalendarPager kind={week ? 'week' : 'month'} pageKey={week ? (cur.cells[0] ?? month) : month}>
          {grid(cur.pageMonth, cur.cells)}
        </CalendarPager>
        <div className="sc-swipe__pane sc-swipe__pane--next" aria-hidden inert>
          {grid(next.pageMonth, next.cells)}
        </div>
      </div>
    </div>
  );
}

/** 방향을 정하기 전 흔들림 허용(px). */
const SLOP_PX = 10;
/** 가로가 세로보다 이만큼 커야 가로 스와이프로 본다(목록 스크롤과 섞이지 않게). */
const DIRECTION_RATIO = 1.5;
/** 놓은 뒤 미끄러지는 시간 — globals.css `.sc-swipe__track--settle` 과 같다. */
const SETTLE_MS = 300;
/** 마지막 움직임이 이보다 오래됐으면 놓을 때 속도를 0 으로 본다. */
const RELEASE_STALE_MS = 100;

/**
 * 손가락을 따라 트랙을 끌고, 놓으면 [swipeCommit] 대로 이웃 페이지까지 미끄러지거나 제자리로 돌아온다.
 * 미끄러짐이 끝나면 [onCommit] 을 부르고 트랙을 가운데로 되돌린다 — 부모가 같은 커밋에서 페이지를 바꾸므로
 * 화면은 이어진다.
 */
function usePageSwipe(onCommit: (dir: 1 | -1) => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  /** null: 아직 방향 모름, true: 가로(이 영역이 맡는다), false: 세로(손 뗄 때까지 무시). */
  const horizontal = useRef<boolean | null>(null);
  /** 최근 두 위치 — 손을 뗄 때 속도를 잰다. */
  const samples = useRef<{ x: number; t: number }[]>([]);
  const width = useRef(1);
  /** 끌고 난 직후의 click 을 막는다(칸이 링크라 손을 뗀 자리의 날짜로 가 버린다). */
  const dragged = useRef(false);
  const [dx, setDx] = useState(0);
  /** null: 끄는 중·정지, 그 외: 그 페이지(-1·0·1)로 미끄러지는 중. */
  const [target, setTarget] = useState<-1 | 0 | 1 | null>(null);

  const reset = () => {
    start.current = null;
    horizontal.current = null;
    setDx(0);
    setTarget(null);
  };

  const handlers = {
    onTouchStart: (e: React.TouchEvent<HTMLDivElement>) => {
      dragged.current = false;
      const p = e.touches[0];
      if (e.touches.length !== 1 || !p || target !== null) {
        start.current = null;
        if (target === null) setDx(0);
        return;
      }
      width.current = e.currentTarget.clientWidth || 1;
      start.current = { x: p.clientX, y: p.clientY };
      horizontal.current = null;
      samples.current = [{ x: p.clientX, t: e.timeStamp }];
    },
    onTouchMove: (e: React.TouchEvent) => {
      const s = start.current;
      const p = e.touches[0];
      if (s === null || !p) return;
      const mx = p.clientX - s.x;
      const my = p.clientY - s.y;
      if (horizontal.current === null) {
        if (Math.abs(mx) < SLOP_PX && Math.abs(my) < SLOP_PX) return;
        horizontal.current = Math.abs(mx) > Math.abs(my) * DIRECTION_RATIO;
      }
      if (!horizontal.current) return;
      samples.current = [...samples.current.slice(-1), { x: p.clientX, t: e.timeStamp }];
      setDx(mx);
    },
    onTouchEnd: (e: React.TouchEvent) => {
      if (start.current === null) return;
      const wasHorizontal = horizontal.current === true;
      start.current = null;
      horizontal.current = null;
      if (!wasHorizontal) return;
      dragged.current = true;
      const [a, b] = samples.current;
      // 멈췄다가 놓으면 touchmove 가 더 오지 않아 마지막 속도가 남는다 — 놓기 직전에 움직이지 않았으면 튕김이 아니다.
      const fresh = b !== undefined && e.timeStamp - b.t <= RELEASE_STALE_MS;
      const vx = fresh && a !== undefined && b.t > a.t ? ((b.x - a.x) / (b.t - a.t)) * 1000 : 0;
      setTarget(swipeCommit(dx, vx, width.current));
    },
    onTouchCancel: () => {
      if (target === null) reset();
    },
    onClickCapture: (e: React.MouseEvent) => {
      if (!dragged.current) return;
      dragged.current = false;
      e.preventDefault();
      e.stopPropagation();
    },
  };

  const finish = () => {
    if (target === null) return;
    const dir = target;
    reset();
    if (dir !== 0) onCommit(dir);
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;
  // transitionend 가 안 오는 경우(이미 제자리라 움직일 게 없음·탭이 숨겨짐)에도 끝낸다.
  useEffect(() => {
    if (target === null) return;
    const timer = setTimeout(() => finishRef.current(), SETTLE_MS + 80);
    return () => clearTimeout(timer);
  }, [target]);

  const trackHandlers = {
    onTransitionEnd: (e: React.TransitionEvent) => {
      if (e.target === e.currentTarget && e.propertyName === 'transform') finish();
    },
  };

  const style: React.CSSProperties = {
    transform:
      target !== null ? (target === 0 ? 'translateX(0)' : `translateX(${-target * 100}%)`) : dx === 0 ? undefined : `translateX(${dx}px)`,
  };

  return { handlers, trackHandlers, style, settling: target !== null };
}
