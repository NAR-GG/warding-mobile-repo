'use client';

import { useEffect, useRef, useState } from 'react';

import { animateScrollTo, cancelScrollAnimation, easeOut } from '../lib/scroll';

/** 네이티브 `_tocLabels`. 경기 데이터 탭의 섹션 헤더(`data-toc="0".."4"`) 순서와 같다. */
const LABELS = ['Champion Pick', 'Player Stats', 'Team Summary', 'Objectives', 'Player Builds'] as const;

/** 스냅 판정(Dart `_snapThreshold`·`_snapRangePx`·`_scrollSnapIdleDelay`). */
const SNAP_THRESHOLD = 2;
const SNAP_RANGE = 70;
const SNAP_IDLE_MS = 120;
/** 스크롤이 멎은 뒤 목차가 사라지기까지(Dart 900ms). */
const HIDE_MS = 900;

function sections(): HTMLElement[] {
  const out: HTMLElement[] = [];
  document.querySelectorAll<HTMLElement>('[data-toc]').forEach((el) => {
    out[Number(el.dataset.toc)] = el;
  });
  return out;
}

/** pinned 탭바 하단 — 섹션 헤더가 이 선을 지날 때마다 활성 점이 바뀐다. */
function thresholdY(): number | null {
  const bar = document.querySelector('.md-tabs');
  return bar ? bar.getBoundingClientRect().bottom : null;
}

/**
 * 경기 데이터 탭 스크롤 중 오른쪽에 떴다 사라지는 목차 — 네이티브 `MatchDetailToc`.
 *
 * 점 칼럼을 위아래로 드래그하면 그 섹션으로 점프한다(탭으로는 이동하지 않는다). 스크롤이
 * 멎으면 가장 가까운 섹션 헤더가 탭바 밑 선에 걸리도록 마저 당긴다(Dart `_snapToNearestSection`).
 */
export function MatchToc({ active }: { active: boolean }) {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const indexRef = useRef(0);
  const colRef = useRef<HTMLDivElement>(null);
  const touching = useRef(false);
  const first = useRef(true);

  useEffect(() => {
    if (!active) {
      setVisible(false);
      return;
    }
    let frame = 0;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let snapTimer: ReturnType<typeof setTimeout> | undefined;

    const recompute = () => {
      const line = thresholdY();
      if (line === null) return;
      let next = 0;
      sections().forEach((el, i) => {
        if (el.getBoundingClientRect().top <= line + 1) next = i;
      });
      // 마지막 섹션이 남은 뷰포트보다 짧으면 헤더가 선을 못 지난다 — 끝까지 내렸으면 마지막이다.
      const doc = document.documentElement;
      if (window.scrollY >= doc.scrollHeight - window.innerHeight - 1) next = LABELS.length - 1;
      if (next !== indexRef.current) {
        indexRef.current = next;
        setIndex(next);
      }
    };

    const snap = () => {
      if (touching.current) return;
      const line = thresholdY();
      if (line === null) return;
      const width = document.documentElement.clientWidth;
      const scale = Math.min(Math.max(width, 320), 430) / 375;
      let closest: number | null = null;
      sections().forEach((el) => {
        const delta = el.getBoundingClientRect().top - line;
        if (closest === null || Math.abs(delta) < Math.abs(closest)) closest = delta;
      });
      if (closest === null || Math.abs(closest) < SNAP_THRESHOLD || Math.abs(closest) > SNAP_RANGE * scale) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const target = Math.min(Math.max(window.scrollY + closest, 0), Math.max(max, 0));
      animateScrollTo(target, 120, easeOut);
    };

    const onScroll = () => {
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = 0;
          recompute();
          setVisible(true);
          clearTimeout(hideTimer);
          hideTimer = setTimeout(() => setVisible(false), HIDE_MS);
        });
      }
      clearTimeout(snapTimer);
      snapTimer = setTimeout(snap, SNAP_IDLE_MS);
    };
    const down = () => {
      touching.current = true;
      cancelScrollAnimation();
    };
    const up = () => {
      touching.current = false;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchend', up, { passive: true });
    window.addEventListener('touchcancel', up, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('touchstart', down);
      window.removeEventListener('touchend', up);
      window.removeEventListener('touchcancel', up);
      cancelAnimationFrame(frame);
      clearTimeout(hideTimer);
      clearTimeout(snapTimer);
    };
  }, [active]);

  // 활성 점이 바뀔 때 1 → 1.3 → 1 로 한 번 통통 튄다(220ms, easeOut).
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const mark = colRef.current?.querySelector<HTMLElement>('.md-toc__mark.is-active');
    mark?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' });
  }, [index]);

  const jumpAt = (clientY: number) => {
    const col = colRef.current;
    const line = thresholdY();
    if (!col || line === null) return;
    const rect = col.getBoundingClientRect();
    if (rect.height <= 0) return;
    const ratio = Math.min(Math.max((clientY - rect.top) / rect.height, 0), 0.999);
    const i = Math.min(Math.max(Math.floor(ratio * LABELS.length), 0), LABELS.length - 1);
    if (i === indexRef.current) return;
    const el = sections()[i];
    if (!el) return;
    // 애니메이션 없이 즉시 점프 — 점을 훑을 때 점 단위로 딱딱 끊어져야 빠릿하다.
    cancelScrollAnimation();
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - line, behavior: 'instant' });
  };

  const shown = active && visible;
  return (
    <div className={`md-toc${shown ? ' is-on' : ''}`} aria-hidden="true">
      <div className="md-toc__box">
        <div className="md-toc__col" ref={colRef}>
          {LABELS.map((label, i) => (
            <div key={label} className="md-toc__row">
              {i === index ? <span className="md-toc__chip">{label}</span> : null}
              <span className="md-toc__slot">
                <i className={`md-toc__mark${i === index ? ' is-active' : ''}`} />
              </span>
            </div>
          ))}
        </div>
        <div
          className="md-toc__strip"
          // 탭으로는 이동하지 않는다 — 스치듯 누르기만 해도 화면이 튄다는 피드백이 있었다. 드래그만 받는다.
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) jumpAt(e.clientY);
          }}
        />
      </div>
    </div>
  );
}
