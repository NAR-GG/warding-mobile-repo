'use client';

import { useEffect, useRef } from 'react';
import { Button } from 'warding-ui';

/**
 * 나가기 확인 팝업 — Dart `_confirmLeaveDialog`(`showNarPopup` 3택).
 *
 * 취소(머문다)·나가기(버린다)·임시저장(저장하고 나간다). 수정 모드는 임시저장이 없어
 * `canSave` 를 끄면 앞의 둘만 남는다. 바깥·ESC 는 취소와 같다(Dart: 취소·바깥 탭 → 머무른다).
 */
export function LeaveDialog({
  open,
  title,
  message,
  cancelLabel,
  discardLabel,
  saveLabel,
  canSave,
  onCancel,
  onDiscard,
  onSave,
}: {
  open: boolean;
  title: string;
  message: string;
  cancelLabel: string;
  discardLabel: string;
  saveLabel: string;
  canSave: boolean;
  onCancel: () => void;
  onDiscard: () => void;
  onSave: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el === null) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog ref={ref} className="wd-dialog" onClose={onCancel}>
      <div className="wd-dialog__card">
        <h2 className="wd-dialog__title">{title}</h2>
        <p className="wd-dialog__message">{message}</p>
        <div className="wd-dialog__actions write-leave__actions">
          <Button variant="type2" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant="type2" onClick={onDiscard}>
            {discardLabel}
          </Button>
          {canSave ? (
            <Button variant="type1" onClick={onSave}>
              {saveLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}
