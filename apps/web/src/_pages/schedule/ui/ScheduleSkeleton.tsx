import { useTranslations } from 'next-intl';

import { toWeekStart, weekdayKeys } from '../lib/calendar';

/**
 * 일정 로딩 — 네이티브 `ScheduleCalendarSkeleton`: 요일 줄 + 5주 격자(칸마다 날짜 숫자 14×14, 경기 칩 28×8).
 * 박스는 알파 0.3 ↔ 0.6 으로 1100ms 씩 오간다. 실제 칸 높이(56)와 같아서 로딩이 끝나도 목록이 밀리지 않는다.
 */
const bx = (w: number, h: number, r = 4) => (
  <span className="mdsk-box" style={{ flex: 'none', width: `calc(${w} * var(--scale))`, height: `calc(${h} * var(--scale))`, borderRadius: r }} />
);

export function ScheduleSkeleton() {
  const t = useTranslations('schedule');
  const keys = weekdayKeys(toWeekStart(null));
  return (
    <main className="sc sc--stage" aria-busy="true">
      <header className="sc-head">
        <span className="sc-head__month">
          <span className="mdsk-box" style={{ display: 'inline-block', width: 'calc(110 * var(--scale))', height: 'calc(28 * var(--scale))' }} />
        </span>
        <span className="mdsk-box" style={{ width: 'calc(96 * var(--scale))', height: 'calc(30 * var(--scale))', borderRadius: 15, marginRight: 'calc(10 * var(--scale))' }} />
        <span className="mdsk-box" style={{ width: 'calc(44 * var(--scale))', height: 'calc(44 * var(--scale))', borderRadius: '50%' }} />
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
      <div aria-hidden="true">
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 'calc(32 * var(--scale))' }}>{bx(16, 8, 2)}</div>
        <div style={{ height: 'calc(8 * var(--scale))', background: 'rgba(255,255,255,0.03)' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 'calc(12 * var(--scale))', padding: 'calc(8 * var(--scale)) calc(16 * var(--scale)) 0' }}>
          {bx(130, 18)}
          <span style={{ flex: 1, height: 1, background: 'var(--color-nar-line)' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'calc(16 * var(--scale))', padding: 'calc(26 * var(--scale)) calc(28 * var(--scale)) calc(10 * var(--scale))' }}>
          {bx(30, 30, 15)}
          {bx(90, 20)}
        </div>
        <div style={{ height: 1, background: 'var(--color-nar-line)' }} />
        <div style={{ height: 'calc(138 * var(--scale))', boxSizing: 'border-box', padding: 'calc(10 * var(--scale)) calc(16 * var(--scale))', background: 'var(--color-nar-bg-tertiary)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'calc(10 * var(--scale))' }}>
            {bx(26, 26, 6)}
            {bx(58, 26, 8)}
            {bx(130, 14)}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 calc(24 * var(--scale))', marginTop: 'calc(10 * var(--scale))' }}>
            {bx(50, 50, 10)}
            {bx(60, 28)}
            {bx(50, 50, 10)}
          </div>
        </div>
      </div>
    </main>
  );
}
