'use client';

import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useOptimistic, useTransition } from 'react';

import { PLAYER_TABS, type PlayerTab } from '../lib/tabs';

/**
 * 탭 바 5개(피드·일정·위키·기록·응원). 화면 위쪽에 붙어 스크롤해도 남는다(`position: sticky`).
 *
 * **탭 상태는 URL(`?tab=`)이다.** 누르면 `router.replace` 로 검색 파라미터를 바꾸고, 서버가 그 탭을
 * 다시 SSR 로 그려 `children` 자리에 끼운다(이 컴포넌트는 막대만 쥔다). 서버 응답이 오기 전에도 눌린
 * 탭이 바로 켜지도록 낙관적으로 표시한다. `replace` 라 탭을 오가도 뒤로가기 기록이 쌓이지 않는다 —
 * 뒤로가기는 선수 페이지에서 나가는 것이다.
 */
export function PlayerTabs({ active }: { active: PlayerTab }) {
  const t = useTranslations('player');
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(active);

  function select(tab: PlayerTab) {
    if (tab === shown) return;
    startTransition(() => {
      setShown(tab);
      // 다른 검색 파라미터(`/my-player?id=` 의 선수)는 그대로 둔다 — 탭만 바꾼다.
      const next = new URLSearchParams(search.toString());
      next.set('tab', tab);
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    });
  }

  return (
    <div className="pl-ptabs" role="tablist" aria-label={t('tabsAria')}>
      {PLAYER_TABS.map((tab) => (
        <button
          key={tab}
          type="button"
          role="tab"
          id={`pl-tab-${tab}`}
          aria-selected={shown === tab}
          aria-controls="pl-tabpanel"
          className={`pl-ptabs__tab${shown === tab ? ' pl-ptabs__tab--on' : ''}`}
          onClick={() => select(tab)}
        >
          {t(`tab.${tab}`)}
        </button>
      ))}
    </div>
  );
}
