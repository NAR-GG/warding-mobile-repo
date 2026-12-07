'use client';

import { useEffect, useRef } from 'react';

import { RULES_FULL } from '../lib/rules';

/**
 * 커뮤니티 이용규칙 전문 — Dart `community_rules_sheet.dart`.
 *
 * 바텀시트가 아니라 **거의 전체 높이의 다이얼로그**다. 규칙은 길어서 어차피 전체 높이를 쓰고,
 * 위에서 아래로 읽는 문서라 시트처럼 끌어내리는 제스처가 스크롤과 싸운다. 상단 여백(24)만 남기고
 * 꽉 채운 뒤 닫기는 X 로(바깥 눌러도 닫힌다 — `showDialog` 기본값).
 *
 * `## ` 로 시작하는 줄은 소제목, 빈 줄은 10 간격, 나머지는 본문이다(Dart `_blocks` 와 같다).
 */
export function RulesDialog({
  open,
  title,
  closeLabel,
  onClose,
}: {
  open: boolean;
  title: string;
  closeLabel: string;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el === null) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="rules-dialog"
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        // 내용 밖(= 위쪽 24 여백의 배경)을 눌렀을 때만 닫는다.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open ? (
        <div className="rules-dialog__card">
          <div className="rules-dialog__head">
            <h2 className="rules-dialog__title">{title}</h2>
            <button type="button" className="rules-dialog__close" aria-label={closeLabel} onClick={onClose}>
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <div className="rules-dialog__divider" />
          <div className="rules-dialog__body">
            {RULES_FULL.trim()
              .split('\n')
              .map((raw, i) => {
                const line = raw.trim();
                if (line === '') return <div key={i} className="rules-dialog__gap" />;
                if (line.startsWith('## ')) {
                  return (
                    <h3 key={i} className="rules-dialog__heading">
                      {line.slice(3)}
                    </h3>
                  );
                }
                return (
                  <p key={i} className="rules-dialog__line">
                    {line}
                  </p>
                );
              })}
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
