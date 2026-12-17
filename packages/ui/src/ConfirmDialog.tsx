'use client';

import { useEffect, useRef, type ReactNode } from 'react';

import { Button } from './Button';
import { CommonButton } from './CommonButton';
import { useUiLabels } from './labels';

/**
 * 확인 알럿 — Flutter `core/ui/nar_alert_dialog.dart` 의 웹 구현.
 *
 * 수치는 Dart 와 맞춘다 — 카드 285 · radius 16 · padding 24,
 * 타이틀 18/w500, 설명 12/w500, 버튼은 취소 `type2` / 확인 `type1`.
 *
 * **`<dialog>` 를 쓴다.** 직접 만든 오버레이는 포커스 가둠·ESC·바깥 클릭을
 * 전부 손으로 구현해야 하는데, 브라우저가 `showModal()` 로 이미 한다.
 * 웹뷰(WKWebView)도 지원한다.
 */
export type ConfirmDialogProps = {
  open: boolean;
  title: string;
  message: string;
  cancelLabel?: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
  /** 확인 버튼을 눌러 처리 중인 동안 비활성화한다. */
  pending?: boolean;
  /** 취소 버튼을 감춘다 — 안내만 하는 팝업(네이티브 `showNarPopup` 의 확인 한 개). */
  hideCancel?: boolean;
  wideConfirm?: boolean;
  children?: ReactNode;
};

export function ConfirmDialog({
  open,
  title,
  message,
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
  pending = false,
  hideCancel = false,
  wideConfirm = false,
  children,
}: ConfirmDialogProps) {
  const labels = useUiLabels();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el === null) return;
    // 이미 열린 dialog 에 showModal 을 다시 부르면 예외가 난다.
    if (open) {
      el.removeAttribute('data-closing');
      if (!el.open) el.showModal();
      return;
    }
    if (!el.open) return;
    // 네이티브 `showDialog` 처럼 150ms 페이드로 사라진다(`styles.css` `wd-dialog-fade`). 동작 줄이기면 바로 닫는다.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.close();
      return;
    }
    el.setAttribute('data-closing', '');
    const timer = setTimeout(() => {
      el.removeAttribute('data-closing');
      if (el.open) el.close();
    }, 150);
    return () => clearTimeout(timer);
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="wd-dialog"
      // ESC·바깥 클릭으로 닫힐 때도 상태를 되돌린다 — 안 하면 `open` 이
      // true 로 남아 다시 열리지 않는다.
      onClose={onCancel}
      onCancel={(e) => {
        // 처리 중에는 ESC 로 못 닫게 한다(요청은 이미 나갔다).
        if (pending) e.preventDefault();
      }}
    >
      <div className="wd-dialog__card">
        <h2 className="wd-dialog__title">{title}</h2>
        <p className="wd-dialog__message">{message}</p>
        {children}
        <div className="wd-dialog__actions">
          {hideCancel ? null : (
            <Button variant="type2" onClick={onCancel} disabled={pending}>
              {cancelLabel ?? labels.cancel}
            </Button>
          )}
          {wideConfirm ? (
            <CommonButton variant="light" onClick={onConfirm} disabled={pending}>
              {confirmLabel ?? labels.confirm}
            </CommonButton>
          ) : (
            <Button variant="type1" onClick={onConfirm} disabled={pending}>
              {confirmLabel ?? labels.confirm}
            </Button>
          )}
        </div>
      </div>
    </dialog>
  );
}
