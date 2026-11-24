'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** 헤더가 탭을 옮기기 직전에 남기는 방향(+1: 오른쪽 탭으로, -1: 왼쪽 탭으로). */
export const TAB_DIR_KEY = 'wd-activity-tab-dir';

/**
 * 탭 본문 슬라이드 — Dart `PageView.animateToPage(220ms, easeOut)` 의 웹 구현.
 *
 * 웹은 탭이 라우트라 새 탭 본문이 새로 그려진다. 이웃 탭으로 옮겼으면 그 본문이 이동 방향의 바깥에서
 * 220ms 동안 밀려 들어온다(인접하지 않은 탭은 Dart 처럼 점프 — 헤더가 방향을 남기지 않는다).
 */
export function TabSlide({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let dir = 0;
    try {
      dir = Number(sessionStorage.getItem(TAB_DIR_KEY) ?? 0);
      sessionStorage.removeItem(TAB_DIR_KEY);
    } catch {
      return;
    }
    const el = ref.current;
    if (el === null || (dir !== 1 && dir !== -1)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.animate(
      [{ transform: `translateX(${dir * 100}%)` }, { transform: 'translateX(0)' }],
      { duration: 220, easing: 'cubic-bezier(0, 0, 0.58, 1)' },
    );
  }, []);

  return (
    <div className="act-clip">
      <div ref={ref}>{children}</div>
    </div>
  );
}
