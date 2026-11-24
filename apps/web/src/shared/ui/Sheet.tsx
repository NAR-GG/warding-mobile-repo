'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/**
 * 바닥 시트 — Dart `showAppBottomSheet` 의 웹 구현.
 *
 * **`<dialog>` 를 쓴다**(`ConfirmDialog` 와 같은 이유 — 포커스 가둠·ESC·바깥 클릭을
 * 브라우저가 한다). 바깥(배경)을 누르면 닫힌다. 선수 페이지·내 선수(월즈) 화면이
 * 쓰는 도메인 없는 틀이라 `shared/ui` 에 둔다(`packages/ui` 는 Dart `core/ui/` 의
 * 짝이라 올리지 않는다). 클래스 접두어 `pl-` 은 처음 쓴 화면의 흔적이다.
 */
export function Sheet({
  open,
  onClose,
  label,
  aboveNav = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  /** 네이티브 하단 네비(탭 화면의 떠 있는 알약)가 시트 위에 그려지는 화면이면 true — 버튼이 가려지지 않게 바닥을 띄운다. */
  aboveNav?: boolean;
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
      className={aboveNav ? 'pl-sheet pl-sheet--nav' : 'pl-sheet'}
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
