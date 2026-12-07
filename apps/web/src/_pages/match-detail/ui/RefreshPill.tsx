'use client';

import { useLayoutEffect, useRef } from 'react';

/**
 * 경기 상세 하단 '새로고침' 캡슐 — 네이티브 `MatchDetailRefreshPill`.
 *
 * - 라벨이 바뀌면(새로고침 ↔ 반영 완료) 캡슐 폭이 200ms `easeOut` 으로 따라가고(`AnimatedContainer`),
 *   글자는 150ms 크로스페이드한다(`AnimatedSwitcher`).
 * - 새로고침 중에는 아이콘 자리에 돌아가는 스피너가 선다(`CircularProgressIndicator`).
 */
export function RefreshPill({
  label,
  refreshing,
  onTap,
}: {
  label: string;
  refreshing: boolean;
  onTap: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const prevWidth = useRef<number | null>(null);

  // 렌더 직후 폭이 달라졌으면 이전 폭에서 새 폭으로 200ms 이어 준다(FLIP).
  useLayoutEffect(() => {
    const el = ref.current;
    if (el === null) return;
    const next = el.getBoundingClientRect().width;
    const prev = prevWidth.current;
    prevWidth.current = next;
    if (prev === null || Math.abs(prev - next) < 0.5) return;
    if (typeof el.animate !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.animate([{ width: `${prev}px` }, { width: `${next}px` }], {
      duration: 200,
      easing: 'cubic-bezier(0, 0, 0.58, 1)',
    });
  }, [label]);

  return (
    <button ref={ref} type="button" className="md-refresh" onClick={onTap}>
      <span key={label} className="md-refresh__label">
        {label}
      </span>
      {refreshing ? (
        <span className="md-refresh__spin" aria-hidden="true" />
      ) : (
        <img src="/icons/reload.svg" alt="" aria-hidden="true" />
      )}
    </button>
  );
}
