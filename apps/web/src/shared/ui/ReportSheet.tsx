'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { Sheet } from './Sheet';

/** 신고 사유 한 줄 — 서버로 보낼 코드(`value`)와 화면에 보일 이름(`label`). */
export type ReportReason = { value: string; label: string };

/** Dart `CommunityReportReason` 의 코드. 사유를 따로 주지 않으면 이 여섯 개가 뜬다. */
const DEFAULT_CODES = ['abuse', 'obscene', 'ad', 'fraud', 'spam', 'etc'] as const;
/** 기타 상세 입력 길이 — Dart `_ReasonPicker` 의 `maxLength: 200`. */
const DETAIL_MAX = 200;
const ETC = 'etc';

/**
 * 신고 사유 선택 시트 — Dart `showReportReasonSheet`(`report_sheet.dart`) 의 웹 구현.
 *
 * **도메인을 모른다.** 무엇을 신고하는지(글·한마디·위키 이력)는 부르는 쪽이 `onSubmit` 에서
 * 처리하므로 `shared/ui` 에 둔다(`Sheet` 와 같은 이유). 사유 코드 여섯 개와 기타 상세
 * 입력은 Dart 와 같고, **기타는 상세를 적어야 보낼 수 있다**(사유 없이 접수하면 운영자가
 * 처리할 수 없다). 시트를 닫았다 열면 선택이 초기화된다(Dart 는 열 때마다 새로 만든다).
 *
 * `onSubmit(reason, detail)` — `detail` 은 기타일 때만 값이 있고 나머지는 `undefined`.
 * 제출 뒤 시트를 닫는 것은 부르는 쪽 몫이다(`onClose` 를 부른다).
 */
export function ReportSheet({
  open,
  onClose,
  onSubmit,
  reasons,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (reason: string, detail?: string) => void;
  /** 기본 여섯 사유 대신 쓸 목록. 기타(`etc`) 값이 있으면 상세 입력이 뜬다. */
  reasons?: readonly ReportReason[];
}) {
  const t = useTranslations('reportSheet');
  const list: readonly ReportReason[] = reasons ?? DEFAULT_CODES.map((c) => ({ value: c, label: t(c) }));
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState('');

  useEffect(() => {
    if (open) {
      setSelected(null);
      setDetail('');
    }
  }, [open]);

  const isEtc = selected === ETC;
  const submittable = selected !== null && (!isEtc || detail.trim() !== '');

  return (
    <Sheet open={open} onClose={onClose} label={t('title')} frame>
      <div className="rs">
        <h2 className="rs__title">{t('title')}</h2>
        <div role="radiogroup" aria-label={t('title')}>
          {list.map((r) => (
            <button
              key={r.value}
              type="button"
              role="radio"
              aria-checked={r.value === selected}
              className="rs__row"
              onClick={() => setSelected(r.value)}
            >
              <span className={`rs__radio${r.value === selected ? ' rs__radio--on' : ''}`} aria-hidden="true" />
              {r.label}
            </button>
          ))}
        </div>
        {isEtc ? (
          <textarea
            className="rs__detail"
            rows={3}
            maxLength={DETAIL_MAX}
            value={detail}
            placeholder={t('etcHint')}
            aria-label={t('etcHint')}
            // eslint-disable-next-line jsx-a11y/no-autofocus -- Dart 도 기타를 고르면 입력칸에 포커스를 준다.
            autoFocus
            onChange={(e) => setDetail(e.target.value)}
          />
        ) : null}
        <button
          type="button"
          className="rs__submit"
          disabled={!submittable}
          onClick={() => {
            if (selected === null || !submittable) return;
            onSubmit(selected, isEtc ? detail.trim() : undefined);
          }}
        >
          {t('submit')}
        </button>
      </div>
    </Sheet>
  );
}
