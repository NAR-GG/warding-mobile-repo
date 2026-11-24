'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { useSnack } from './Toast';

/** 이만큼(손가락 이동 기준 ×저항) 끌어야 새로고침이 걸린다. */
const TRIGGER = 80;
const MAX_PULL = 120;
/** 손가락 이동 대비 인디케이터 이동 비율(저항). */
const RESISTANCE = 0.5;

/**
 * 당겨서 새로고침 — Flutter `AppRefreshIndicator` 의 웹뷰 구현.
 *
 * 문서 맨 위(`scrollY <= 0`)에서 아래로 끌면 둥근 인디케이터가 내려오고, 임계를 넘겨 놓으면
 * `onRefresh` 를 돌린 뒤 **"반영 완료!" 스낵바를 1초** 띄운다(앱 공용 규칙). 인디케이터 색은
 * Dart 와 같다 — 배경 `narDark600`, 스피너 `narText`.
 *
 * 맨 위에서만 걸리고, 끄는 도중 스크롤이 시작되면 취소한다. 당기는 동안은 브라우저 기본
 * 스크롤(iOS 바운스)을 막아 인디케이터가 손가락을 따라가게 한다.
 */
export function PullToRefresh({
  onRefresh,
  children,
}: {
  /** 끝나면 인디케이터가 사라진다. 안에서 던지면 멈추므로 호출부가 삼킨다. */
  onRefresh: () => Promise<void> | void;
  children: ReactNode;
}) {
  const t = useTranslations('common');
  const snack = useSnack();
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const busy = useRef(false);
  const latest = useRef(onRefresh);
  latest.current = onRefresh;
  const show = snack.show;
  const doneLabel = t('refreshDone');

  useEffect(() => {
    let startY: number | null = null;
    let dist = 0;

    const down = (e: TouchEvent) => {
      const p = e.touches[0];
      const blocked = e.target instanceof Element ? e.target.closest('[data-no-pull], input, textarea, select, dialog') : null;
      startY = !busy.current && e.touches.length === 1 && p && window.scrollY <= 0 && !blocked ? p.clientY : null;
      dist = 0;
    };
    const move = (e: TouchEvent) => {
      const p = e.touches[0];
      if (startY === null || !p) return;
      const dy = p.clientY - startY;
      if (dy <= 0 || window.scrollY > 0) {
        if (dist > 0) setPull(0);
        dist = 0;
        return;
      }
      dist = Math.min(dy * RESISTANCE, MAX_PULL);
      if (e.cancelable) e.preventDefault();
      setPull(dist);
    };
    const end = () => {
      const fired = startY !== null && dist >= TRIGGER * RESISTANCE;
      startY = null;
      dist = 0;
      if (!fired) {
        setPull(0);
        return;
      }
      busy.current = true;
      setRefreshing(true);
      setPull(TRIGGER * RESISTANCE);
      void Promise.resolve()
        .then(() => latest.current())
        .catch(() => {})
        .finally(() => {
          busy.current = false;
          setRefreshing(false);
          setPull(0);
          show(doneLabel, { ms: 1000, dark: true });
        });
    };

    document.addEventListener('touchstart', down, { passive: true });
    document.addEventListener('touchmove', move, { passive: false });
    document.addEventListener('touchend', end, { passive: true });
    document.addEventListener('touchcancel', end, { passive: true });
    return () => {
      document.removeEventListener('touchstart', down);
      document.removeEventListener('touchmove', move);
      document.removeEventListener('touchend', end);
      document.removeEventListener('touchcancel', end);
    };
  }, [show, doneLabel]);

  const visible = pull > 0 || refreshing;
  return (
    <>
      {visible ? (
        <div
          className={refreshing ? 'wd-ptr wd-ptr--spin' : 'wd-ptr'}
          style={{ transform: `translate(-50%, ${pull}px)`, opacity: Math.min(1, pull / 30) }}
          aria-hidden="true"
        >
          <span className="wd-ptr__ring" />
        </div>
      ) : null}
      {children}
      {snack.node}
    </>
  );
}
