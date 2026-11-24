'use client';

import { useCallback, useEffect, useRef, type ReactNode } from 'react';

/** Flutter 모달 바텀시트(Material 3) 의 퇴장 시간. 진입(250ms)은 CSS 애니메이션이다. */
const EXIT_MS = 200;
/** `BottomSheet` 가 드래그를 닫힘으로 보는 기준 — 속도 700px/s 초과 또는 높이의 절반 이상. */
const FLING_VELOCITY = 700;
const CLOSE_FRACTION = 0.5;

/**
 * 바닥 시트 — Dart `showAppBottomSheet` 의 웹 구현.
 *
 * **`<dialog>` 를 쓴다**(`ConfirmDialog` 와 같은 이유 — 포커스 가둠·ESC·바깥 클릭을
 * 브라우저가 한다). 선수 페이지·내 선수(월즈) 화면이 쓰는 도메인 없는 틀이라
 * `shared/ui` 에 둔다(`packages/ui` 는 Dart `core/ui/` 의 짝이라 올리지 않는다).
 * 클래스 접두어 `pl-` 은 처음 쓴 화면의 흔적이다.
 *
 * 네이티브와 같은 동작: 아래에서 올라오고(250ms) 내려가며(200ms), **아래로 끌어 닫는다**
 * (속도 700px/s 초과 또는 절반 이상 내려가면 닫힘, 아니면 제자리). 바깥(배경)을 눌러도 닫힌다.
 */
export function Sheet({
  open,
  onClose,
  label,
  aboveNav = true,
  frame = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  /**
   * 네이티브 하단 네비(탭 화면의 떠 있는 알약)가 시트 위에 그려지는 화면이면 true — 버튼이 가려지지 않게
   * 바닥을 띄운다. **기본값이 true 다**: 웹은 화면이 탭 안(네비 있음)인지 푸시(네비 없음)인지 알 수 없고,
   * `WebLink` 로 들어가는 화면은 전부 탭 안이라 가려지는 쪽이 더 나쁘다(여백이 남는 쪽이 낫다).
   */
  aboveNav?: boolean;
  /** Dart `AppBottomSheet` 의 틀 안쪽 여백(위 12·좌우 16)을 그대로 쓴다. 내용이 자기 여백을 따로 두지 않는 시트용. */
  frame?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const closing = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  /** 퇴장 애니메이션(200ms)을 돌린 뒤 [after] 를 부른다. */
  const dismiss = useCallback((after: () => void) => {
    const el = ref.current;
    if (el === null || closing.current) return;
    closing.current = true;
    el.classList.add('pl-sheet--closing');
    timer.current = setTimeout(() => {
      closing.current = false;
      el.classList.remove('pl-sheet--closing');
      el.style.removeProperty('transform');
      el.style.removeProperty('--pl-sheet-drag');
      after();
    }, EXIT_MS);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (el === null) return;
    // 이미 열린 dialog 에 showModal 을 다시 부르면 예외가 난다.
    if (open && !el.open) el.showModal();
    if (!open && el.open) dismiss(() => el.close());
  }, [open, dismiss]);

  // 아래로 끌어 닫기. 시트가 스크롤 맨 위일 때만 시작한다.
  useEffect(() => {
    const el = ref.current;
    if (el === null) return;
    let startY = 0;
    let dragging = false;
    // 시트 안 스크롤 영역(긴 신고 사유 목록 등)이 이미 아래로 스크롤돼 있으면 그 스크롤이 먼저다.
    let scrolled = false;
    let samples: { y: number; t: number }[] = [];

    const down = (e: TouchEvent) => {
      const p = e.touches[0];
      if (!p || e.touches.length !== 1 || closing.current) return;
      startY = p.clientY;
      dragging = false;
      scrolled = false;
      for (let n = e.target instanceof Element ? e.target : null; n !== null && n !== el; n = n.parentElement) {
        if (n.scrollTop > 0) {
          scrolled = true;
          break;
        }
      }
      samples = [{ y: p.clientY, t: performance.now() }];
    };
    const move = (e: TouchEvent) => {
      const p = e.touches[0];
      if (!p || samples.length === 0 || closing.current) return;
      const dy = p.clientY - startY;
      if (!dragging) {
        if (dy <= 6 || scrolled || el.scrollTop > 0) return;
        dragging = true;
        el.style.transition = 'none';
      }
      samples.push({ y: p.clientY, t: performance.now() });
      if (samples.length > 8) samples.shift();
      el.style.transform = `translateY(${Math.max(0, dy)}px)`;
      e.preventDefault();
    };
    const end = (e: TouchEvent) => {
      const p = e.changedTouches[0];
      const was = dragging;
      dragging = false;
      if (!was || !p) return;
      const dy = Math.max(0, p.clientY - startY);
      const now = performance.now();
      const first = samples.find((q) => now - q.t <= 120) ?? samples[0];
      const last = samples[samples.length - 1];
      const v = first && last && last.t > first.t ? ((last.y - first.y) / (last.t - first.t)) * 1000 : 0;
      const closeIt = v > FLING_VELOCITY || dy / el.offsetHeight >= CLOSE_FRACTION;
      el.style.removeProperty('transition');
      if (closeIt) {
        el.style.setProperty('--pl-sheet-drag', `${dy}px`);
        dismiss(() => el.close());
      } else {
        // 제자리로 되돌린다.
        el.style.transition = `transform ${EXIT_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`;
        el.style.transform = 'translateY(0)';
        timer.current = setTimeout(() => {
          el.style.removeProperty('transition');
          el.style.removeProperty('transform');
        }, EXIT_MS);
      }
    };
    el.addEventListener('touchstart', down, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', end, { passive: true });
    el.addEventListener('touchcancel', end, { passive: true });
    return () => {
      el.removeEventListener('touchstart', down);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
    };
  }, [dismiss]);

  return (
    <dialog
      ref={ref}
      className={`pl-sheet${aboveNav ? ' pl-sheet--nav' : ''}${frame ? ' pl-sheet--frame' : ''}`}
      aria-label={label}
      onClose={onClose}
      onCancel={(e) => {
        // ESC — 퇴장 애니메이션을 거쳐 닫는다.
        e.preventDefault();
        dismiss(() => ref.current?.close());
      }}
      onClick={(e) => {
        // 내용 밖(= dialog 자신의 ::backdrop 영역)을 눌렀을 때만 닫는다.
        if (e.target === e.currentTarget) dismiss(() => ref.current?.close());
      }}
    >
      {open ? <div className="pl-sheet__body">{children}</div> : null}
    </dialog>
  );
}
