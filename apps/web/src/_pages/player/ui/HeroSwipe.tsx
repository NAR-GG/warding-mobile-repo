'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type ReactNode } from 'react';

import { haptic } from '@/shared/bridge';

/** 가로가 세로보다 이만큼 커야 가로 스와이프로 본다(세로 스크롤과 섞이지 않게). */
const DIRECTION_RATIO = 1.5;
/** 방향을 정하기 전 흔들림 허용(px). */
const SLOP_PX = 8;
/** 이만큼 끌고 놓으면 넘긴다(px). */
const COMMIT_PX = 70;
/** 갈 선수가 없는 쪽으로 끌면 이만큼만 따라온다(끝이라는 신호). */
const EDGE_RESISTANCE = 0.25;

/**
 * 선수 히어로를 좌우로 밀어 "내 선수" 줄의 이전·다음 선수로 넘긴다(인스타 스토리처럼). 히어로가 손가락을 따라
 * 끌리고, 충분히 밀고 놓으면 그 방향으로 빠지며 이웃 선수로 `replace` 한다 — 선수마다 뒤로가기가 쌓이지 않게
 * 줄의 링크와 같은 방식이다. 지금 켜 둔 탭(`?tab=`)은 들고 간다.
 *
 * 아래 탭 영역의 좌우 스와이프(탭 넘기기, `useTabSwipe`)와 겹치지 않게 `data-no-tab-swipe` 로 이 영역을 뺀다.
 */
export function HeroSwipe({
  prevHref,
  nextHref,
  children,
}: {
  prevHref: string | null;
  nextHref: string | null;
  children: ReactNode;
}) {
  const router = useRouter();
  const start = useRef<{ x: number; y: number } | null>(null);
  /** null: 아직 방향 모름, true: 가로(이 영역이 맡는다), false: 세로(손 뗄 때까지 무시). */
  const horizontal = useRef<boolean | null>(null);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [leaving, setLeaving] = useState<1 | -1 | null>(null);

  if (prevHref === null && nextHref === null) return <>{children}</>;

  const targetFor = (d: number) => (d < 0 ? nextHref : prevHref);

  /** 진행 중인 제스처를 버리고 제자리로 돌린다 — 두 번째 손가락·터치 취소는 이동을 확정하지 않는다. */
  const reset = () => {
    start.current = null;
    horizontal.current = null;
    setDragging(false);
    setDx(0);
  };

  const onStart = (e: React.TouchEvent) => {
    const p = e.touches[0];
    if (e.touches.length !== 1) {
      reset();
      return;
    }
    if (leaving !== null || !p) return;
    start.current = { x: p.clientX, y: p.clientY };
    horizontal.current = null;
  };
  const onMove = (e: React.TouchEvent) => {
    const s = start.current;
    const p = e.touches[0];
    if (!s || !p) return;
    const mx = p.clientX - s.x;
    const my = p.clientY - s.y;
    if (horizontal.current === null) {
      if (Math.abs(mx) < SLOP_PX && Math.abs(my) < SLOP_PX) return;
      horizontal.current = Math.abs(mx) > Math.abs(my) * DIRECTION_RATIO;
      if (horizontal.current) setDragging(true);
    }
    if (!horizontal.current) return;
    setDx(targetFor(mx) === null ? mx * EDGE_RESISTANCE : mx);
  };
  const onEnd = () => {
    if (start.current === null) return;
    const wasHorizontal = horizontal.current === true;
    start.current = null;
    horizontal.current = null;
    setDragging(false);
    if (!wasHorizontal) return;
    const target = targetFor(dx);
    if (target === null || Math.abs(dx) < COMMIT_PX) {
      setDx(0);
      return;
    }
    haptic('selection');
    setLeaving(dx < 0 ? -1 : 1);
    const tab = new URL(window.location.href).searchParams.get('tab');
    const sep = target.includes('?') ? '&' : '?';
    router.replace(tab === null ? target : `${target}${sep}tab=${encodeURIComponent(tab)}`);
  };

  const style: React.CSSProperties =
    leaving !== null
      ? { transform: `translateX(${leaving * 40}%)`, opacity: 0 }
      : { transform: dx === 0 ? undefined : `translateX(${dx}px)`, transition: dragging ? 'none' : undefined };

  return (
    <div
      className="pl-heroswipe"
      data-no-tab-swipe
      style={style}
      onTouchStart={onStart}
      onTouchMove={onMove}
      onTouchEnd={onEnd}
      onTouchCancel={reset}
    >
      {children}
    </div>
  );
}
