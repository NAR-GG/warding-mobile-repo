'use client';

import { useEffect, useState, type ReactNode } from 'react';

import { PLAYER_TABS, type PlayerTab } from '../lib/tabs';
import { useTabSelection } from './TabSelection';

/** 슬라이드 시간 — 경기 상세(`md-slide`)·네이티브 `AnimatedSwitcher` 와 같은 250ms. */
const SLIDE_MS = 250;

const indexOf = (tab: PlayerTab) => PLAYER_TABS.indexOf(tab);

/**
 * 탭 다섯 개의 내용을 모두 쥐고, 켜진 탭만 보이며 옆으로 밀어 바꾼다 — 경기 상세의 탭 전환과 같은 방식이다.
 *
 * **서버를 다시 부르지 않는다.** 내용은 서버가 첫 렌더에 한꺼번에 내려 주고(탭마다 `Suspense` 라 첫 화면은
 * 막지 않는다) 여기서는 `hidden` 으로 가리기만 한다 — 그래서 탭을 눌러도 로딩이 없다. 탭 순서가 오른쪽으로
 * 가면(피드 → 일정) 새 탭이 오른쪽에서 들어오고 나가는 탭은 왼쪽으로 밀려난다. 첫 렌더에는 움직이지 않는다.
 *
 * 나가는 패널은 `aria-hidden`·`inert` 라 포커스·스크린리더·터치를 받지 않는다. 모션 줄이기 설정이면
 * 나가는 패널을 그리지 않아 즉시 바뀐다(CSS).
 */
export function TabSlide({ panels }: { panels: Record<PlayerTab, ReactNode> }) {
  const { shown } = useTabSelection();
  const [seen, setSeen] = useState(shown);
  const [leaving, setLeaving] = useState<{ tab: PlayerTab; forward: boolean } | null>(null);

  if (seen !== shown) {
    setSeen(shown);
    setLeaving({ tab: seen, forward: indexOf(shown) > indexOf(seen) });
  }

  useEffect(() => {
    if (leaving === null) return;
    const id = setTimeout(() => setLeaving(null), SLIDE_MS);
    return () => clearTimeout(id);
  }, [leaving]);

  return (
    <div className="pl-slide">
      {PLAYER_TABS.map((tab) => {
        const on = tab === shown;
        const out = leaving !== null && leaving.tab === tab;
        const cls = [
          'pl-slide__pane',
          on && leaving !== null ? `pl-slide__in-${leaving.forward ? 'right' : 'left'}` : '',
          out ? `pl-slide__out-${leaving.forward ? 'left' : 'right'}` : '',
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <div
            key={tab}
            id={`pl-tabpanel-${tab}`}
            role="tabpanel"
            aria-labelledby={`pl-tab-${tab}`}
            className={cls}
            hidden={!on && !out}
            aria-hidden={out ? true : undefined}
            inert={out ? true : undefined}
          >
            {panels[tab]}
          </div>
        );
      })}
    </div>
  );
}
