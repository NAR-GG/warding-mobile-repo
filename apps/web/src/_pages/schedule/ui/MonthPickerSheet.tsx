'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { Sheet } from '@/shared/ui';

/**
 * 월 선택 시트 — 헤더의 'yyyy.MM' 을 누르면 연다. 네이티브 `MonthPickerSheet` 는 날짜까지
 * 고르는 미니 캘린더지만, 웹은 날짜를 본 캘린더에서 고르므로 **연·월만** 고른다(달 이동이
 * 화살표로 한 칸씩뿐이라 멀리 가기 불편한 것을 푸는 용도다). 글자가 없는 숫자 UI 라 번역이
 * 필요 없다.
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
  onPick: (month: string) => void;
}) {
  const t = useTranslations('schedule');
  const [year, setYear] = useState(Number(month.slice(0, 4)));

  useEffect(() => {
    if (open) setYear(Number(month.slice(0, 4)));
  }, [open, month]);

  return (
    <Sheet open={open} onClose={onClose} label={t('pickMonth')} aboveNav>
      <div className="sc-mp">
        <div className="sc-mp__year">
          <button type="button" onClick={() => setYear((y) => y - 1)} aria-label={String(year - 1)}>
            ‹
          </button>
          <strong>{year}</strong>
          <button type="button" onClick={() => setYear((y) => y + 1)} aria-label={String(year + 1)}>
            ›
          </button>
        </div>
        <div className="sc-mp__months">
          {Array.from({ length: 12 }, (_, i) => {
            const value = `${year}-${String(i + 1).padStart(2, '0')}`;
            return (
              <button
                key={value}
                type="button"
                className={`sc-mp__month${value === month ? ' sc-mp__month--on' : ''}`}
                onClick={() => onPick(value)}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>
    </Sheet>
  );
}
