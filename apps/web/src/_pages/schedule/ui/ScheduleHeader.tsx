'use client';

import { useTranslations } from 'next-intl';
import { useLayoutEffect, useState } from 'react';

let lastLabel: { text: string; at: number } | null = null;

import { SpoilerToggle } from './SpoilerToggle';

/**
 * 일정 탭 헤더 — 네이티브 `ScheduleHeader`: 왼쪽 큰 월 라벨(누르면 그 자리에서 월간 ↔ 주간), 오른쪽에 스포방지
 * 토글과 44×44 원형 필터 버튼. **탭 화면이라 뒤로가기가 없다**(하단 네비가 있다).
 */
export function ScheduleHeader({
  monthLabel,
  open,
  onMonthTap,
  onFilterTap,
  filterActive,
}: {
  monthLabel: string;
  /** 월간이 펼쳐져 있는가 — 라벨 옆 화살표가 뒤집힌다. */
  open: boolean;
  onMonthTap: () => void;
  onFilterTap: () => void;
  filterActive: boolean;
}) {
  const t = useTranslations('schedule');
  // 월 라벨도 그리드와 같이 미끄러진다(네이티브는 PageView 진행률을 구독해 같은 프레임에 그린다).
  // 달이 바뀌면 화면이 다시 마운트되므로(`SchedulePage` 의 key) 직전 라벨은 모듈 변수로 이어받는다.
  const [slide] = useState<{ id: number; dir: 1 | -1 } | null>(() => {
    const from = lastLabel !== null && Date.now() - lastLabel.at < 60_000 ? lastLabel.text : null;
    if (from === null || from === monthLabel) return null;
    const diff = monthIdx(monthLabel) - monthIdx(from);
    return Math.abs(diff) === 1 ? { id: 1, dir: diff > 0 ? 1 : -1 } : null;
  });
  useLayoutEffect(() => {
    lastLabel = { text: monthLabel, at: Date.now() };
    return () => {
      if (lastLabel !== null) lastLabel.at = Date.now();
    };
  }, [monthLabel]);
  return (
    <header className="sc-head">
      <button type="button" className="sc-head__month" aria-expanded={open} onClick={onMonthTap}>
        <span
          key={slide?.id ?? 0}
          className={slide !== null ? 'sc-head__label sc-head__label--slide' : 'sc-head__label'}
          style={slide !== null ? { ['--pg-from' as string]: String(slide.dir) } : undefined}
        >
          {monthLabel}
        </span>
        <img className={`sc-head__chev${open ? ' sc-head__chev--open' : ''}`} src="/icons/chevron-down.svg" alt="" />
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

/** `YYYY.MM` → 연·월 번호. */
function monthIdx(label: string): number {
  return Number(label.slice(0, 4)) * 12 + Number(label.slice(5, 7));
}
