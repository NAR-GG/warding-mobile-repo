'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

/**
 * 링크 추가 다이얼로그 — Flutter `_addLink` 의 `AlertDialog`.
 *
 * 카드(`narDark600`)에 제목 16/w700, URL 입력 한 줄, 텍스트 버튼 둘(취소·추가)이다.
 * `<dialog>` 를 쓰는 이유는 `ConfirmDialog` 와 같다(포커스·ESC·바깥 클릭을 브라우저가 한다).
 */
export function LinkDialog({
  open,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  onCancel: () => void;
  /** 입력값(앞뒤 공백 제거)을 넘긴다. 검증은 호출부가 한다(Dart 와 같다). */
  onConfirm: (url: string) => void;
}) {
  const t = useTranslations('communityWrite');
  const ref = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState('');

  useEffect(() => {
    const el = ref.current;
    if (el === null) return;
    if (open && !el.open) {
      setValue('');
      el.showModal();
    }
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog ref={ref} className="wd-dialog" onClose={onCancel}>
      <form
        className="write-link"
        // type=url 의 브라우저 검증 말풍선을 쓰지 않는다 — 잘못된 링크는
        // 호출부가 안내 문구로 알린다(Dart `communityLinkInvalid`).
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm(value.trim());
        }}
      >
        <h2 className="write-link__title">{t('linkDialogTitle')}</h2>
        <input
          className="write-link__input"
          type="url"
          inputMode="url"
          autoFocus
          autoCapitalize="off"
          autoCorrect="off"
          value={value}
          placeholder={t('linkHint')}
          onChange={(e) => setValue(e.target.value)}
        />
        <div className="write-link__actions">
          <button type="button" className="write-link__btn" onClick={onCancel}>
            {t('cancel')}
          </button>
          <button
            type="submit"
            className="write-link__btn write-link__btn--confirm"
          >
            {t('linkConfirm')}
          </button>
        </div>
      </form>
    </dialog>
  );
}
