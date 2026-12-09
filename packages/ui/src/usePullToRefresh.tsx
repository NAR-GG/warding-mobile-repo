'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

import { requestHaptic } from './haptic';
import { useSnackBar } from './SnackBar';

/** 이 거리(손가락 이동 px)를 넘겨 놓으면 새로고침이 시작된다. */
const TRIGGER_PX = 150;
/** 인디케이터가 따라 내려오는 최대 거리와, 새로고침 중에 머무는 높이. */
const MAX_PULL_PX = 110;
const HOLD_PX = 56;
/** 당기는 동안 손가락보다 느리게 따라온다(iOS 바운스 물리 감쇠와 비슷하게). */
const DAMPING = 0.5;
/** "반영 완료!" 스낵바 — 네이티브 `AppRefreshIndicator`: 1초, `narDark600`. */
const DONE_MS = 1000;

/**
 * 당겨서 새로고침 — Dart `AppRefreshIndicator`(`core/ui/app_refresh_indicator.dart`)의 웹 구현.
 *
 * 문서 스크롤이 맨 위일 때 아래로 당기면 인디케이터(원형, `narDark600` 배경·`narText` 스피너)가
 * 내려오고, 충분히 당긴 채 놓으면 [onRefresh] 를 돌린 뒤 **"반영 완료!"** 를 1초 띄운다.
 * 열린 시트(`<dialog>`) 위에서는 시작하지 않고, 가로로 더 움직이는 제스처는 무시한다.
 *
 * 당김 거리·감쇠는 Material `RefreshIndicator` 에 맞춘 근사값이다(실기기 비교는 못 했다).
 *
 * 화면은 반환한 `node` 를 어딘가에 렌더하면 된다.
 */
export function usePullToRefresh({
  onRefresh,
  doneLabel,
  showDone = true,
}: {
  onRefresh: () => Promise<void>;
  doneLabel: string;
  /** `false` 면 "반영 완료!" 스낵바를 띄우지 않는다(Dart `showCompleteSnackBar: false` — 선수 페이지). */
  showDone?: boolean;
}): { node: ReactNode } {
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const { snack, show } = useSnackBar();
  const refreshRef = useRef(onRefresh);
  refreshRef.current = onRefresh;
  const busyRef = useRef(false);
  const labelRef = useRef(doneLabel);
  labelRef.current = doneLabel;
  const showDoneRef = useRef(showDone);
  showDoneRef.current = showDone;

  useEffect(() => {
    let startY = 0;
    let startX = 0;
    let active = false;
    let armed = false;
    let ticked = false;

    const down = (e: TouchEvent) => {
      const p = e.touches[0];
      active = false;
      if (!p || e.touches.length !== 1 || busyRef.current) return;
      if (window.scrollY > 0 || document.querySelector('dialog[open]')) return;
      startY = p.clientY;
      startX = p.clientX;
      armed = true;
      ticked = false;
    };
    const move = (e: TouchEvent) => {
      const p = e.touches[0];
      if (!armed || !p) return;
      const dy = p.clientY - startY;
      const dx = p.clientX - startX;
      if (!active) {
        if (dy < 8 || Math.abs(dx) > dy) {
          if (dy < -4) armed = false; // 위로 가면 일반 스크롤
          return;
        }
        if (window.scrollY > 0) {
          armed = false;
          return;
        }
        active = true;
      }
      // 놓으면 새로고침되는 지점을 넘는 순간 한 번 울린다(iOS 당겨서 새로고침과 같다).
      if (!ticked && dy >= TRIGGER_PX) {
        ticked = true;
        requestHaptic('light');
      } else if (ticked && dy < TRIGGER_PX) {
        ticked = false;
      }
      setPull(Math.min(MAX_PULL_PX, Math.max(0, dy * DAMPING)));
      if (e.cancelable) e.preventDefault();
    };
    const end = (e: TouchEvent) => {
      const p = e.changedTouches[0];
      const was = active;
      active = false;
      armed = false;
      if (!was || !p) {
        setPull(0);
        return;
      }
      if (p.clientY - startY >= TRIGGER_PX) {
        busyRef.current = true;
        setBusy(true);
        setPull(HOLD_PX);
        // 네이티브 `AppRefreshIndicator` 는 `onRefresh` 가 **끝난 뒤에만** "반영 완료!" 를 띄운다 —
        // 던지면(실패) 스낵바 없이 인디케이터만 사라진다.
        const finish = () => {
          busyRef.current = false;
          setBusy(false);
          setPull(0);
        };
        void refreshRef.current().then(
          () => {
            finish();
            if (showDoneRef.current) show(labelRef.current, { ms: DONE_MS, background: 'var(--color-nar-dark600)' });
          },
          finish,
        );
      } else {
        setPull(0);
      }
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
  }, [show]);

  const node = (
    <>
      {pull > 0 || busy ? (
        <div className="ptr" style={{ transform: `translate(-50%, ${pull}px)` }} aria-hidden="true">
          <span className={`ptr__spinner${busy ? ' is-busy' : ''}`} style={busy ? undefined : { transform: `rotate(${pull * 4}deg)` }} />
        </div>
      ) : null}
      {snack}
    </>
  );
  return { node };
}
