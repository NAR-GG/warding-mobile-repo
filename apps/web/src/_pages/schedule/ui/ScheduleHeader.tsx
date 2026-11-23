'use client';

import { useTranslations } from 'next-intl';

import { SpoilerToggle } from './SpoilerToggle';

/**
 * 일정 탭 헤더 — 네이티브 `ScheduleHeader`: 왼쪽 큰 월 라벨(누르면 월 선택), 오른쪽에 스포방지
 * 토글과 44×44 원형 필터 버튼. **탭 화면이라 뒤로가기가 없다**(하단 네비가 있다).
 */
export function ScheduleHeader({
  monthLabel,
  onMonthTap,
  onFilterTap,
  filterActive,
}: {
  monthLabel: string;
  onMonthTap: () => void;
  onFilterTap: () => void;
  filterActive: boolean;
}) {
  const t = useTranslations('schedule');
  return (
    <header className="sc-head">
      <button type="button" className="sc-head__month" onClick={onMonthTap}>
        {monthLabel}
      </button>
      <SpoilerToggle />
      <button
        type="button"
        className={`sc-head__filter${filterActive ? ' sc-head__filter--on' : ''}`}
        aria-label={t('filterAria')}
        onClick={onFilterTap}
      >
        <span>
          <img src="/icons/filter.svg" alt="" />
        </span>
      </button>
    </header>
  );
}
