'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { CommonButton } from 'warding-ui';

import { Sheet } from '@/shared/ui';

import { isEvidenceUrl, type InfoField, type InfoRow } from '../../lib/wiki';

/**
 * ② 정보 수정 신청 시트 — 잠금 필드를 고르고 바꿀 값과 **근거 링크(필수)** 를 보낸다.
 *
 * 검토 중인 필드는 고를 수 없다(같은 항목에 신청이 겹치지 않게). 신청은 `onSubmit` 이 처리하고
 * 이 시트는 입력만 받는다. 근거는 http(s) 주소만 받는다(`isEvidenceUrl`).
 */
export function InfoRequestSheet({
  open,
  onClose,
  rows,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  rows: readonly InfoRow[];
  onSubmit: (request: { field: InfoField; proposed: string; evidenceUrl: string; memo: string }) => void;
}) {
  const t = useTranslations('playerWiki');
  const [field, setField] = useState<InfoField | null>(null);
  const [proposed, setProposed] = useState('');
  const [url, setUrl] = useState('');
  const [memo, setMemo] = useState('');

  useEffect(() => {
    if (!open) return;
    setField(rows.find((r) => !r.pending)?.field ?? null);
    setProposed('');
    setUrl('');
    setMemo('');
    // 열 때만 초기화한다 — 열려 있는 동안 rows 가 바뀌어도 입력을 지우지 않는다.
  }, [open]);

  const current = rows.find((r) => r.field === field);
  const ok = field !== null && proposed.trim() !== '' && isEvidenceUrl(url);
  const urlBad = url.trim() !== '' && !isEvidenceUrl(url);

  return (
    <Sheet open={open} onClose={onClose} label={t('requestTitle')} frame>
      <div className="pw-req">
        <h2 className="pw-req__title">{t('requestTitle')}</h2>
        <p className="pw-req__sub">{t('requestSub')}</p>

        <div className="pe-field pw-fld">
          <span className="pe-field__label">
            {t('requestField')}
            <em>*</em>
          </span>
          <div className="pw-chips" role="radiogroup" aria-label={t('requestField')}>
            {rows.map((r) => (
              <button
                key={r.field}
                type="button"
                role="radio"
                aria-checked={r.field === field}
                disabled={r.pending}
                className={`sf-chip${r.field === field ? ' sf-chip--on' : ''}`}
                onClick={() => setField(r.field)}
              >
                {t(`field.${r.field}`)}
                {r.pending ? ` · ${t('pendingShort')}` : ''}
              </button>
            ))}
          </div>
        </div>

        <label className="pe-field pw-fld">
          <span className="pe-field__label">{t('requestCurrent')}</span>
          <input className="pe-field__input pw-ro" readOnly value={current?.value ?? '-'} />
        </label>
        <label className="pe-field pw-fld">
          <span className="pe-field__label">
            {t('requestProposed')}
            <em>*</em>
          </span>
          <input
            className="pe-field__input"
            value={proposed}
            maxLength={100}
            onChange={(e) => setProposed(e.target.value)}
          />
        </label>
        <label className="pe-field pw-fld">
          <span className="pe-field__label">
            {t('requestEvidence')}
            <em>*</em>
          </span>
          <input
            className={`pe-field__input${urlBad ? ' pe-field__input--error' : ''}`}
            type="url"
            inputMode="url"
            value={url}
            maxLength={300}
            placeholder={t('requestEvidenceHint')}
            onChange={(e) => setUrl(e.target.value)}
          />
          {urlBad ? <span className="pe-field__error">{t('requestEvidenceBad')}</span> : null}
        </label>
        <label className="pe-field pw-fld">
          <span className="pe-field__label">{t('requestMemo')}</span>
          <input
            className="pe-field__input"
            value={memo}
            maxLength={200}
            placeholder={t('requestMemoHint')}
            onChange={(e) => setMemo(e.target.value)}
          />
        </label>

        <div className="pw-req__cta">
          <CommonButton
            variant="primary"
            disabled={!ok}
            onClick={() => {
              if (!ok || field === null) return;
              onSubmit({ field, proposed: proposed.trim(), evidenceUrl: url.trim(), memo: memo.trim() });
            }}
          >
            {t('requestSubmit')}
          </CommonButton>
        </div>
      </div>
    </Sheet>
  );
}
