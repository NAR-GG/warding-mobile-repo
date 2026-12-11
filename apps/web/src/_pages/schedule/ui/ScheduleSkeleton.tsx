import { useTranslations } from 'next-intl';

import { toWeekStart, weekdayKeys } from '../lib/calendar';

/**
 * 일정 로딩 — 실제 첫 화면(목업 v3)과 같은 틀: 헤더 · 주간 한 줄(칸 50) · 손잡이 · 날짜 헤더 · 한 줄 행(68).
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
        <div className="sc-dh">
          {bx(130, 18)}
          {bx(36, 12)}
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="sc-row">
            <span className="sc-row__time">
              {bx(40, 15)}
              <span style={{ height: 'calc(5 * var(--scale))' }} />
              {bx(44, 10)}
            </span>
            <span className="sc-row__teams">
              {bx('60%', 20)}
              {bx('60%', 20)}
            </span>
          </div>
        ))}
      </div>
    </main>
  );
}
