'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import type { PlayerTab } from '../lib/tabs';

type TabSelection = {
  /** 지금 켜진 탭. */
  shown: PlayerTab;
  select: (tab: PlayerTab) => void;
};

const Ctx = createContext<TabSelection | null>(null);

/**
 * 선수 페이지 탭 선택 상태 — 탭 바(`PlayerTabs`)와 탭 내용 슬라이드(`TabSlide`)가 함께 쓴다.
 *
 * **탭 전환은 서버를 부르지 않는다**(경기 상세와 같다). 다섯 탭의 내용이 첫 렌더에 모두 내려와 있어서
 * `select` 는 켜진 탭만 바꾸고, URL(`?tab=`)은 `history.replaceState` 로 맞춘다 — 새로고침·공유·딥링크가
 * 같은 탭을 열고(서버가 `?tab=` 로 처음 켤 탭을 정한다), 뒤로가기 기록은 쌓이지 않는다. 다른 검색 파라미터
 * (`/my-player?id=` 의 선수)는 그대로 둔다. Next 는 `replaceState` 를 `useSearchParams` 와 동기화한다.
 *
 * 서버가 다른 탭을 내려 주면(`active` 가 바뀜 — 다른 경로로 들어온 딥링크) 그 탭으로 따라간다.
 */
export function TabSelectionProvider({ active, children }: { active: PlayerTab; children: ReactNode }) {
  const [shown, setShown] = useState(active);
  const [seenActive, setSeenActive] = useState(active);
  if (seenActive !== active) {
    setSeenActive(active);
    setShown(active);
  }

  const select = useCallback((tab: PlayerTab) => {
    setShown(tab);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }, []);

  const value = useMemo(() => ({ shown, select }), [shown, select]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTabSelection(): TabSelection {
  const v = useContext(Ctx);
  if (v === null) throw new Error('TabSelectionProvider 밖에서 탭 선택을 쓸 수 없다');
  return v;
}
