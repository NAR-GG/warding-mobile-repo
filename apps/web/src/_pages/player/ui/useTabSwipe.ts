'use client';

import { useEffect, useRef } from 'react';

/** 화면 왼쪽 가장자리에서 시작한 제스처는 시스템 뒤로가기 스와이프와 겹쳐 무시한다. */
const EDGE_PX = 24;
/** 이 거리 미만은 스침(탭·세로 스크롤 흔들림). */
const MIN_DX = 40;
/** 가로가 세로보다 이만큼 커야 가로 스와이프로 본다. */
const DIRECTION_RATIO = 1.5;
/** 손을 뗄 때 속도(px/s)가 이 이상이면 짧아도 인정한다 — 네이티브 `onHorizontalDragEnd`(200 미만 무시). */
const MIN_VELOCITY = 200;
/** 속도가 낮아도 이만큼 끌었으면 인정한다(천천히 끈 스와이프). */
const LONG_DRAG_PX = 80;
const VELOCITY_WINDOW_MS = 100;

/** 안쪽에서 가로로 움직이는 것(스크롤 영역·입력·시트)은 그쪽이 이긴다. */
function isBlocked(target: EventTarget | null): boolean {
  let el = target instanceof Element ? target : null;
  if (el?.closest('[data-no-tab-swipe], select, input, textarea, dialog, [role="dialog"]')) return true;
  while (el !== null && el !== document.body) {
    if (el.scrollWidth > el.clientWidth + 1) {
      const ox = getComputedStyle(el).overflowX;
      if (ox === 'auto' || ox === 'scroll') return true;
    }
    el = el.parentElement;
  }
  return false;
}

/**
 * 좌우 스와이프로 탭을 넘긴다 — 경기 상세(`MatchDetailStage`)와 같은 규칙이다. 손가락을 따라 끌리지 않고,
 * 손을 뗄 때 방향·속도를 보고 한 칸 옮긴다(옮기는 모션은 `TabSlide`). 왼쪽으로 밀면 다음 탭, 오른쪽이면 이전 탭,
 * 양 끝에서는 아무 일도 없다.
 */
export function useTabSwipe(go: (delta: 1 | -1) => void): void {
  const goRef = useRef(go);
  goRef.current = go;

  useEffect(() => {
    let start: { x: number; y: number } | null = null;
    let samples: { x: number; t: number }[] = [];

    const down = (e: TouchEvent) => {
      const p = e.touches[0];
      start =
        e.touches.length === 1 && p && p.clientX >= EDGE_PX && !isBlocked(e.target)
          ? { x: p.clientX, y: p.clientY }
          : null;
      samples = p ? [{ x: p.clientX, t: performance.now() }] : [];
    };
    const move = (e: TouchEvent) => {
      const p = e.touches[0];
      if (!start || !p) return;
      samples.push({ x: p.clientX, t: performance.now() });
      if (samples.length > 12) samples.shift();
    };
    const end = (e: TouchEvent) => {
      const s = start;
      start = null;
      const p = e.changedTouches[0];
      if (!s || !p) return;
      const dx = p.clientX - s.x;
      const dy = p.clientY - s.y;
      if (Math.abs(dx) < MIN_DX || Math.abs(dx) < Math.abs(dy) * DIRECTION_RATIO) return;
      const now = performance.now();
      const last = samples[samples.length - 1];
      const from = samples.find((q) => now - q.t <= VELOCITY_WINDOW_MS) ?? samples[0];
      if (!last || !from) return;
      const dt = (last.t - from.t) / 1000;
      const v = dt > 0 ? (last.x - from.x) / dt : 0;
      if (Math.abs(v) < MIN_VELOCITY && Math.abs(dx) < LONG_DRAG_PX) return;
      goRef.current(dx < 0 ? 1 : -1);
    };
    const cancel = () => {
      start = null;
    };

    document.addEventListener('touchstart', down, { passive: true });
    document.addEventListener('touchmove', move, { passive: true });
    document.addEventListener('touchend', end, { passive: true });
    document.addEventListener('touchcancel', cancel, { passive: true });
    return () => {
      document.removeEventListener('touchstart', down);
      document.removeEventListener('touchmove', move);
      document.removeEventListener('touchend', end);
      document.removeEventListener('touchcancel', cancel);
    };
  }, []);
}
