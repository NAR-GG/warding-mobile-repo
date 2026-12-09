'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from 'react';

/**
 * 응원 카드의 움직임 — Dart `SoloCheerCard`(`solo_cheer.dart`)의 애니메이션을 한곳에 모았다.
 * 홈 솔랭 카드(`CheerBar`)와 선수 페이지(`HeroCard`)가 같이 쓴다.
 *
 * | Dart | 여기 |
 * |---|---|
 * | `_heat` + `AnimatedContainer(250ms)` 보라 글로우 | `glowStyle` (기본 0.2, 탭마다 +0.07, 400ms 마다 -0.035) |
 * | `_bump` 180ms, 1→1.06(40%)→1(60%) 합계 숫자 튕김 | `totalRef` 에 WAAPI |
 * | `_count` 800ms easeOutCubic 합계 세어 올리기(폴링으로 온 남의 응원) | `shown` |
 * | `_CheerButton` 포인터 다운 즉시 탭 + AnimatedScale 0.93 / 80ms | `buttonProps` |
 * | `_FxLayer` `+1` 떠오름 800ms + 불꽃 4개 550ms (easeOut) | `fx` (`.cheer-fx*` CSS) |
 *
 * 모션 줄이기 설정이면 Dart 처럼 +1·불꽃·튕김·세어 올리기를 건너뛰고 열기(heat)만 바꾼다.
 */

const BASE_HEAT = 0.2;
const HEAT_STEP = 0.07;
const HEAT_COOL = 0.035;
const COOL_MS = 400;
const COUNT_MS = 800;

type Spark = { x: number; y: number };
type Fx = { id: number; dx: number; sparks: Spark[] };

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/** `--scale`(화면 폭 / 375, px 단위 길이)을 숫자로. 못 읽으면 1. */
function readScale(): number {
  if (typeof document === 'undefined') return 1;
  const n = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--scale'));
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useCheerMotion({
  total,
  onTap,
  disabled = false,
}: {
  total: number;
  onTap: () => void;
  disabled?: boolean;
}): {
  /** 화면에 그릴 합계(세어 올리는 중이면 중간 값). */
  shown: number;
  /** 합계 숫자 요소에 단다 — 튕김이 여기서 돈다. */
  totalRef: RefObject<HTMLElement | null>;
  /** 카드 바깥 박스에 얹는 글로우. */
  glowStyle: CSSProperties;
  /** 응원 버튼에 펼친다 — 누르는 즉시 탭하고(Dart `onPointerDown`) 0.93 으로 눌린다. */
  buttonProps: {
    className: string;
    disabled: boolean;
    onPointerDown: () => void;
    onPointerUp: () => void;
    onPointerCancel: () => void;
    onPointerLeave: () => void;
    onClick: (e: MouseEvent<HTMLButtonElement>) => void;
  };
  /** 버튼을 감싼 `position: relative` 박스 안에 렌더한다. */
  fx: ReactNode;
} {
  const [shown, setShown] = useState(total);
  const [heat, setHeat] = useState(BASE_HEAT);
  const [down, setDown] = useState(false);
  const [fxList, setFxList] = useState<Fx[]>([]);
  const totalRef = useRef<HTMLElement | null>(null);
  const shownRef = useRef(total);
  const prevTotal = useRef(total);
  const ownTaps = useRef(0);
  const raf = useRef<number | null>(null);
  const coolTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const fxSeq = useRef(0);
  const tapRef = useRef(onTap);
  tapRef.current = onTap;

  // 합계가 바뀌면: 내 탭은 바로, 그 밖(폴링·서버 합치기)은 이전 값에서 새 값까지 800ms 세어 올린다.
  useEffect(() => {
    if (total === prevTotal.current) return;
    prevTotal.current = total;
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
    if (ownTaps.current > 0 || reducedMotion()) {
      ownTaps.current = 0;
      shownRef.current = total;
      setShown(total);
      return;
    }
    const from = shownRef.current;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / COUNT_MS);
      const v = Math.round(from + (total - from) * easeOutCubic(t));
      shownRef.current = v;
      setShown(v);
      raf.current = t < 1 ? requestAnimationFrame(step) : null;
    };
    raf.current = requestAnimationFrame(step);
  }, [total]);

  useEffect(
    () => () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
      if (coolTimer.current !== null) clearInterval(coolTimer.current);
    },
    [],
  );

  const press = useCallback(() => {
    ownTaps.current += 1;
    tapRef.current();
    setHeat((h) => Math.min(1, h + HEAT_STEP));
    if (coolTimer.current === null) {
      coolTimer.current = setInterval(() => {
        setHeat((h) => {
          const next = Math.max(BASE_HEAT, h - HEAT_COOL);
          if (next <= BASE_HEAT && coolTimer.current !== null) {
            clearInterval(coolTimer.current);
            coolTimer.current = null;
          }
          return next;
        });
      }, COOL_MS);
    }
    if (reducedMotion()) return;

    // 합계 숫자 튕김 180ms: 1 → 1.06 (40%) → 1 (60%), 왼쪽 가운데 기준.
    const el = totalRef.current;
    if (el !== null && typeof el.animate === 'function') {
      el.animate(
        [
          { transform: 'scale(1)', offset: 0 },
          { transform: 'scale(1.06)', offset: 0.4 },
          { transform: 'scale(1)', offset: 1 },
        ],
        { duration: 180, easing: 'linear' },
      );
    }

    const dx = Math.random() * 44 - 22;
    const sparks: Spark[] = [0, 1, 2, 3].map((i) => {
      const a = ((-90 + (i - 1.5) * 38 + Math.random() * 14) * Math.PI) / 180;
      const d = 30 + Math.random() * 16;
      return { x: Math.cos(a) * d, y: Math.sin(a) * d };
    });
    fxSeq.current += 1;
    const id = fxSeq.current;
    setFxList((l) => [...l, { id, dx, sparks }]);
  }, []);

  const done = useCallback((id: number) => setFxList((l) => l.filter((f) => f.id !== id)), []);

  const glowStyle: CSSProperties = {
    boxShadow: `0 0 calc(${8 + 24 * heat} * var(--scale)) rgba(112, 72, 232, ${heat * 0.35}), 0 0 0 1px rgba(112, 72, 232, ${heat * 0.6})`,
    transition: 'box-shadow var(--motion-base) linear',
  };

  const scale = readScale();
  const fx = (
    <>
      {fxList.map((f) => (
        <span key={f.id} className="cheer-fx" aria-hidden="true">
          <span
            className="cheer-fx__plus"
            style={{ ['--fx-dx' as string]: `${f.dx * scale}px` }}
            onAnimationEnd={() => done(f.id)}
          >
            +1
          </span>
          {f.sparks.map((s, i) => (
            <span
              key={i}
              className="cheer-fx__spark"
              style={{ ['--fx-x' as string]: `${s.x * scale}px`, ['--fx-y' as string]: `${s.y * scale}px` }}
            >
              <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M12 2c.5 3-1.5 4.5-3 6.5C7.5 10.2 6 12 6 14.5 6 18 8.7 21 12 21s6-3 6-6.5c0-2.2-1.2-3.7-2-4.8-.4 1.3-1.2 2-2.2 2.3C14.3 8.5 13.8 4.6 12 2z"
                />
              </svg>
            </span>
          ))}
        </span>
      ))}
    </>
  );

  return {
    shown,
    totalRef,
    glowStyle,
    buttonProps: {
      className: down ? 'cheer-btn cheer-btn--down' : 'cheer-btn',
      disabled,
      onPointerDown: () => {
        if (disabled) return;
        setDown(true);
        press();
      },
      onPointerUp: () => setDown(false),
      onPointerCancel: () => setDown(false),
      onPointerLeave: () => setDown(false),
      // 포인터로 누른 클릭은 이미 처리했다. 키보드(Enter·Space)만 여기서 탭으로 본다(`detail === 0`).
      onClick: (e) => {
        if (disabled || e.detail !== 0) return;
        press();
      },
    },
    fx,
  };
}
