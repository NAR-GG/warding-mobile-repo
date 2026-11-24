import { useTranslations } from 'next-intl';

import { toWeekStart, weekdayKeys } from '../lib/calendar';

/**
 * 일정 로딩 — 네이티브 `ScheduleCalendarSkeleton`: 요일 줄 + 5주 격자(칸마다 날짜 숫자 14×14, 경기 칩 28×8).
 * 박스는 알파 0.3 ↔ 0.6 으로 1100ms 씩 오간다. 실제 칸 높이(56)와 같아서 로딩이 끝나도 목록이 밀리지 않는다.
 */
export function ScheduleSkeleton() {
  const t = useTranslations('schedule');
  const keys = weekdayKeys(toWeekStart(null));
  return (
    <main className="sc sc--stage" aria-busy="true">
      <header className="sc-head">
        <span className="sc-head__month">
          <span className="mdsk-box" style={{ display: 'inline-block', width: 'calc(110 * var(--scale))', height: 'calc(28 * var(--scale))' }} />
        </span>
      </header>
      <div className="sc-grid" aria-hidden="true">
        {keys.map((k) => (
          <span key={k} className="sc-grid__dow">
            {t(k)}
          </span>
        ))}
        <span className="sc-grid__rule" />
        {Array.from({ length: 35 }, (_, i) => (
          <span key={i} className={`sc-day${i % 7 === 6 ? ' sc-day--lastcol' : ''}${i < 7 ? ' sc-day--firstrow' : ''}`}>
            <span
              className="mdsk-box"
              style={{ alignSelf: 'flex-start', margin: 'calc(1 * var(--scale)) 0 calc(6 * var(--scale)) calc(4 * var(--scale))', width: 'calc(14 * var(--scale))', height: 'calc(14 * var(--scale))', borderRadius: 2 }}
            />
            <span
              className="mdsk-box"
              style={{ alignSelf: 'flex-start', marginLeft: 'calc(4 * var(--scale))', width: 'calc(28 * var(--scale))', height: 'calc(8 * var(--scale))', borderRadius: 2 }}
            />
          </span>
        ))}
      </div>
    </main>
  );
}
