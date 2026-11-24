'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

import { usePref } from '@/shared/bridge';
import { Sheet } from '@/shared/ui';

import { loadCalendarChipsAction } from '../api/actions';
import { monthGrid, monthOf, shiftMonth, toWeekStart, weekdayKeys } from '../lib/calendar';

/**
 * 날짜 피커 시트 — 헤더의 'yyyy.MM' 을 누르면 연다. 네이티브 `MonthPickerSheet` 와 같다:
 * ◁ yyyy.MM ▷ 화살표는 **시트 안 캘린더만** 넘기고(본 화면은 그대로), 경기 있는 날은 흰 글자 +
 * 점, 날짜를 고르면 그 날짜를 돌려주며 닫힌다. 점은 전체 리그로 조회한다(네이티브 본 캘린더의
 * 기본 필터가 전체라서다).
 */
export function MonthPickerSheet({
  open,
  onClose,
  month,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  /** 보고 있는 달 `YYYY-MM`. */
  month: string;
  /** 고른 날짜 `YYYY-MM-DD`. */
  onPick: (date: string) => void;
}) {
  const t = useTranslations('schedule');
  const { value } = usePref('calendarWeekStart');
  const start = toWeekStart(value);
  const [shown, setShown] = useState(month);
  const [days, setDays] = useState<Record<string, Set<string>>>({});
  const requested = useRef(new Set<string>());

  useEffect(() => {
    if (open) setShown(month);
  }, [open, month]);

  // 시트가 보여 주는 달의 경기 날짜를 받는다(달마다 한 번).
  useEffect(() => {
    if (!open || requested.current.has(shown)) return;
    requested.current.add(shown);
    const target = shown;
    void loadCalendarChipsAction({ month: target, league: 'ALL', teamIds: [] }).then((r) => {
      if (r === null) requested.current.delete(target);
      const set = new Set(
        Object.entries(r ?? {})
          .filter(([, v]) => v.length > 0)
          .map(([k]) => k),
      );
      setDays((d) => ({ ...d, [target]: set }));
    });
  }, [open, shown]);

  const matchDays = days[shown];
  const cells = monthGrid(shown, start);

  return (
    <Sheet open={open} onClose={onClose} label={t('pickMonth')} aboveNav>
      <div className="sc-mp">
        <div className="sc-mp__nav">
          <button type="button" onClick={() => setShown((m) => shiftMonth(m, -1))} aria-label={shiftMonth(shown, -1)}>
            <img src="/icons/nar-left.svg" alt="" />
          </button>
          <strong>{shown.replace('-', '.')}</strong>
          <button type="button" onClick={() => setShown((m) => shiftMonth(m, 1))} aria-label={shiftMonth(shown, 1)}>
            <img src="/icons/nar-right.svg" alt="" />
          </button>
        </div>
        <div className="sc-mp__dow">
          {weekdayKeys(start).map((k) => (
            <span key={k}>{t(k)}</span>
          ))}
        </div>
        <div className="sc-mp__grid">
          {cells.map((cell) => {
            if (monthOf(cell) !== shown) return <span key={cell} className="sc-mp__blank" aria-hidden />;
            const has = matchDays?.has(cell) === true;
            return (
              <button
                key={cell}
                type="button"
                className={`sc-mp__day${has ? ' sc-mp__day--has' : ''}`}
                onClick={() => onPick(cell)}
              >
                <span>{Number(cell.slice(8, 10))}</span>
                <i aria-hidden />
              </button>
            );
          })}
        </div>
      </div>
    </Sheet>
  );
}
