'use client';

import type { ReactNode } from 'react';
import { CommonButton } from 'warding-ui';

import { Sheet } from '@/shared/ui';

import { StarInput } from './StarInput';

/**
 * 평점·한줄평 작성 시트의 **틀** — Flutter `rating_comment_sheet.dart` 의 웹 구현에서 저장 로직을 뺀 것.
 *
 * 평점 페이지(별점 + 한줄평 150자)와 선수 페이지 응원 탭(별점 없는 한마디 40자)이 같은 시트를 쓴다.
 * 상태(별점·글)와 저장은 호출부가 갖는다 — 그래서 서버 액션을 몰라도 되고, 레이어 규칙(widgets 는
 * `_pages` 를 모른다)도 지킨다.
 *
 * - `stars` 를 주면 별점 입력을 그리고, 안 주면 뺀다(한마디는 별점이 없다 — spec 결정).
 * - `subject.position` 이 없으면 라인 아이콘·포지션을 그리지 않는다.
 * - `nativeMaxLength` 를 끄면 입력 길이를 `maxLength` 속성으로 막지 않는다 — 이모지 등 UTF-16 두 칸짜리
 *   글자를 호출부가 코드포인트로 세어 자를 때 쓴다.
 */
export function RatingComposeSheet({
  open,
  onClose,
  title,
  closeLabel,
  subject,
  stars,
  value,
  onChange,
  maxLength,
  count,
  nativeMaxLength = true,
  placeholder,
  warning,
  submitLabel,
  submitDisabled,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  subject?: {
    name: string;
    /** 없으면 라인·포지션 줄을 그리지 않는다. */
    position?: string;
    /** `null` 이면 회색 자리 상자(포지션은 있는데 아이콘을 모를 때). */
    laneSrc?: string | null;
  };
  stars?: { value: number; onChange: (next: number) => void; label: string };
  value: string;
  onChange: (next: string) => void;
  maxLength: number;
  /** 글자 수 표시 — 안 주면 `value.length`. */
  count?: number;
  nativeMaxLength?: boolean;
  placeholder: string;
  warning: string;
  submitLabel: string;
  submitDisabled: boolean;
  onSubmit: () => void;
}) {
  return (
    // 네이티브 `showModalBottomSheet` — 공용 `Sheet`(올라오기·끌어 닫기·배경 탭)에 평점 시트 모양만 덮는다.
    <Sheet open={open} onClose={onClose} label={title} className="rating-sheet">
      <div className="rating-sheet__card">
        {/* 헤더: 타이틀 + 닫기(24, narLine2). */}
        <div className="rating-sheet__head">
          <p className="rating-sheet__title">{title}</p>
          <button type="button" className="rating-sheet__close" aria-label={closeLabel} onClick={onClose}>
            <span
              aria-hidden="true"
              style={{ maskImage: 'url(/icons/close.svg)', WebkitMaskImage: 'url(/icons/close.svg)' }}
            />
          </button>
        </div>

        {subject ? (
          <p className="rating-sheet__player">
            <span className="rating-sheet__name">{subject.name.trim()}</span>
            {subject.position !== undefined ? (
              <>
                {subject.laneSrc ? (
                  <img className="rating-sheet__lane" src={subject.laneSrc} alt="" />
                ) : (
                  <span className="rating-sheet__lane rating-sheet__lane--none" aria-hidden="true" />
                )}
                <span className="rating-sheet__pos">{subject.position}</span>
              </>
            ) : null}
          </p>
        ) : null}

        {stars ? (
          <div className="rating-sheet__stars">
            <StarInput value={stars.value} onChange={stars.onChange} label={stars.label} starSize={32} gap={4} />
          </div>
        ) : null}

        <textarea
          className="rating-sheet__input"
          value={value}
          maxLength={nativeMaxLength ? maxLength : undefined}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
        <p className="rating-sheet__counter">
          {count ?? value.length}
          <span>/{maxLength}</span>
        </p>
        <p className="rating-sheet__warning">{warning}</p>

        <CommonButton variant="primary" onClick={onSubmit} disabled={submitDisabled}>
          {submitLabel}
        </CommonButton>
      </div>
    </Sheet>
  );
}
