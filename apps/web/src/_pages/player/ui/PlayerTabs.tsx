'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';

import { PLAYER_TABS } from '../lib/tabs';
import { useTabSelection } from './TabSelection';
import { useTabSwipe } from './useTabSwipe';

/**
 * 탭 바 5개(피드·일정·위키·기록·응원). 화면 위쪽에 붙어 스크롤해도 남는다(`position: sticky`).
 *
 * 선택 상태(URL `?tab=` + 낙관적 표시)는 `TabSelection` 이 쥔다 — 이 컴포넌트는 막대와 입력만 맡는다.
 *
 * **좌우 스와이프로도 탭을 넘긴다**(`useTabSwipe` — 경기 상세와 같은 규칙). 옮기는 모션은 탭 내용 쪽
 * `TabSlide` 가 낸다.
 */
export function PlayerTabs() {
  const t = useTranslations('player');
  const { shown, select } = useTabSelection();

  // 연속으로 밀어도 낙관적으로 켜진 탭(`shown`) 기준으로 한 칸씩 옮긴다.
  const shownRef = useRef(shown);
  shownRef.current = shown;
  useTabSwipe((delta) => {
    const next = PLAYER_TABS[PLAYER_TABS.indexOf(shownRef.current) + delta];
    if (next !== undefined) select(next);
  });

  return (
    <div className="pl-ptabs" role="tablist" aria-label={t('tabsAria')}>
      {PLAYER_TABS.map((tab) => (
        <button
          key={tab}
          type="button"
          role="tab"
          id={`pl-tab-${tab}`}
          aria-selected={shown === tab}
          aria-controls={`pl-tabpanel-${tab}`}
          className={`pl-ptabs__tab${shown === tab ? ' pl-ptabs__tab--on' : ''}`}
          onClick={() => {
            if (tab !== shown) select(tab);
          }}
        >
          {t(`tab.${tab}`)}
        </button>
      ))}
    </div>
  );
}
