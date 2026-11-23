'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/**
 * 바닥 시트 — Dart `showAppBottomSheet` 의 웹 구현.
 *
 * **`<dialog>` 를 쓴다**(`ConfirmDialog` 와 같은 이유 — 포커스 가둠·ESC·바깥 클릭을
 * 브라우저가 한다). 바깥(배경)을 누르면 닫힌다. 선수 페이지의 두 시트(구독·경기
 * 알림)만 쓰므로 `packages/ui` 로 올리지 않는다.
 */
export function Sheet({
  open,
  onClose,
  label,
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el === null) return;
    // 이미 열린 dialog 에 showModal 을 다시 부르면 예외가 난다.
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="pl-sheet"
      aria-label={label}
      onClose={onClose}
      onClick={(e) => {
        // 내용 밖(= dialog 자신의 ::backdrop 영역)을 눌렀을 때만 닫는다.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open ? <div className="pl-sheet__body">{children}</div> : null}
    </dialog>
  );
}
