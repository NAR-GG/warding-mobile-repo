'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { ReportReason } from 'warding-api/server';

import { Sheet } from '@/shared/ui';

/** `⋯` 메뉴에서 고른 동작(Dart `CommunityMoreAction`). */
export type MoreAction = 'report' | 'block' | 'edit' | 'delete';

/**
 * `⋯` → 더보기 메뉴. 글과 댓글이 같은 시트를 쓴다(Dart `showCommunityMoreSheet`).
 *
 * 내가 쓴 것이면 수정·삭제만 뜬다 — 자기 글을 신고하거나 자기를 차단할 일은 없다.
 * 남의 것이면 신고와 차단이 뜬다. 삭제는 확인 없이 바로 간다(Dart 와 같다).
 */
export function MoreSheet({
  open,
  mine,
  onClose,
  onPick,
}: {
  open: boolean;
  mine: boolean;
  onClose: () => void;
  onPick: (action: MoreAction) => void;
}) {
  const t = useTranslations('community.more');
  return (
    <Sheet open={open} onClose={onClose} label={t('report')}>
      <div className="cm-menu">
        {mine ? (
          <>
            <button type="button" className="cm-menu__row" onClick={() => onPick('edit')}>
              {t('edit')}
            </button>
            <button
              type="button"
              className="cm-menu__row cm-menu__row--danger"
              onClick={() => onPick('delete')}
            >
              {t('delete')}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="cm-menu__row cm-menu__row--danger"
              onClick={() => onPick('report')}
            >
              {t('report')}
            </button>
            <button type="button" className="cm-menu__row" onClick={() => onPick('block')}>
              {t('block')}
            </button>
          </>
        )}
      </div>
    </Sheet>
  );
}

const REASONS: { value: ReportReason; key: string }[] = [
  { value: 'ABUSE', key: 'abuse' },
  { value: 'OBSCENE', key: 'obscene' },
  { value: 'AD', key: 'ad' },
  { value: 'FRAUD', key: 'fraud' },
  { value: 'SPAM', key: 'spam' },
  { value: 'ETC', key: 'etc' },
];

/** 상세 사유 상한(Dart `maxLength: 200`). */
const DETAIL_MAX = 200;

/**
 * 신고 사유 선택 시트(Dart `showReportReasonSheet`).
 *
 * 사유를 고르면 라디오가 켜지고, **기타는 상세를 적어야 보낼 수 있다**(운영자가 사유 없이는
 * 처리를 못 한다). 사유 없이는 버튼이 비활성이다.
 */
export function ReportSheet({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (reason: ReportReason, detail: string | null) => void;
}) {
  const t = useTranslations('community.report');
  return (
    <Sheet open={open} onClose={onClose} label={t('title')}>
      {open ? <ReportForm onSubmit={onSubmit} /> : null}
    </Sheet>
  );
}

function ReportForm({ onSubmit }: { onSubmit: (reason: ReportReason, detail: string | null) => void }) {
  const t = useTranslations('community.report');
  const [selected, setSelected] = useState<ReportReason | null>(null);
  const [detail, setDetail] = useState('');

  const etc = selected === 'ETC';
  const submittable = selected !== null && (!etc || detail.trim() !== '');

  return (
    <div className="cm-report">
      <h2 className="cm-report__title">{t('title')}</h2>
      {REASONS.map((r) => (
        <button
          key={r.value}
          type="button"
          className="cm-report__reason"
          role="radio"
          aria-checked={selected === r.value}
          onClick={() => setSelected(r.value)}
        >
          <span className={selected === r.value ? 'cm-report__radio is-on' : 'cm-report__radio'} />
          {t(r.key)}
        </button>
      ))}
      {etc ? (
        <div className="cm-report__detail">
          <textarea
            className="cm-report__field"
            value={detail}
            maxLength={DETAIL_MAX}
            rows={2}
            placeholder={t('etcHint')}
            // 기타를 고르면 입력칸에 포커스가 간다(Dart `autofocus`).
            autoFocus
            onChange={(e) => setDetail(e.target.value)}
          />
          <span className="cm-report__count">
            {detail.length}/{DETAIL_MAX}
          </span>
        </div>
      ) : null}
      <button
        type="button"
        className={submittable ? 'cm-report__submit is-on' : 'cm-report__submit'}
        disabled={!submittable}
        onClick={() => selected !== null && onSubmit(selected, etc ? detail.trim() : null)}
      >
        {t('submit')}
      </button>
    </div>
  );
}
