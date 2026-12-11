import { useTranslations } from 'next-intl';

import { toWeekStart, weekdayKeys } from '../lib/calendar';

/**
 * 일정 로딩 — 실제 첫 화면과 같은 틀: 헤더 · 주간 한 줄(칸 50) · 손잡이 · 날짜 헤더 · 리그 헤더 · 경기 카드.
 * 높이를 맞춰 로딩이 끝나도 목록이 밀리지 않는다.
 */
const bx = (w: number | string, h: number, r = 4) => (
  <span
    className="mdsk-box"
    style={{
      flex: 'none',
      width: typeof w === 'number' ? `calc(${w} * var(--scale))` : w,
      height: `calc(${h} * var(--scale))`,
      borderRadius: r,
    }}
  />
);

export function ScheduleSkeleton() {
  const t = useTranslations('schedule');
  const keys = weekdayKeys(toWeekStart(null));
  return (
    <main className="sc sc--stage" aria-busy="true">
      <header className="sc-head">
        <span className="sc-head__month">{bx(110, 28)}</span>
        <span className="mdsk-box" style={{ width: 'calc(96 * var(--scale))', height: 'calc(30 * var(--scale))', borderRadius: 15, marginRight: 'calc(10 * var(--scale))' }} />
        {bx(44, 44, 22)}
      </header>
      <div className="sc-grid" aria-hidden="true">
        {keys.map((k) => (
          <span key={k} className={`sc-grid__dow${k === 'weekSun' ? ' sc-grid__dow--sun' : ''}`}>
            {t(k)}
          </span>
        ))}
        {keys.map((k) => (
          <span key={k} className="sc-day">
            {bx(16, 16, 4)}
          </span>
        ))}
      </div>
      <div className="sc-handle" aria-hidden="true">
        <i />
      </div>
      <div aria-hidden="true">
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
