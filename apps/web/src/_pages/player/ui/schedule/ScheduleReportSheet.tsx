'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Chip, ChipRow, CommonButton } from 'warding-ui';

import { Sheet } from '@/shared/ui';

import {
  REPORT_PLACE_MAX,
  REPORT_TITLE_MAX,
  validateReport,
} from '../../lib/schedule/rules';
import { REPORT_KINDS, type ReportKind, type ScheduleReport } from '../../lib/schedule/types';

const KIND_KEY: Record<ReportKind, string> = {
  broadcast: 'kindBroadcast',
  fanmeeting: 'kindFanmeeting',
  support: 'kindSupport',
  collab: 'kindCollab',
  interview: 'kindInterview',
};

/**
 * 일정 제보 시트(목업 ⑤) — 종류는 화이트리스트, 제목·날짜·출처 링크 필수, 검토 뒤 공개.
 * 통과한 제보를 `onSubmit` 으로 올리면 부르는 쪽이 서버로 보내고 "내 제보 · 검토 중" 카드를 얹는다.
 * 서버가 출처 링크를 필수로 요구하므로 링크는 필수 그대로다. 보내는 동안(`busy`)은 다시 못 누른다.
 */
export function ScheduleReportSheet({
  open,
  todayKey,
  busy = false,
  onClose,
  onSubmit,
}: {
  open: boolean;
  todayKey: string;
  busy?: boolean;
  onClose: () => void;
  onSubmit: (report: ScheduleReport) => void | Promise<void>;
}) {
  const t = useTranslations('playerSchedule');
  const [kind, setKind] = useState<ReportKind | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [place, setPlace] = useState('');
  const [link, setLink] = useState('');

  useEffect(() => {
    if (!open) return;
    setKind(undefined);
    setTitle('');
    setDate('');
    setTime('');
    setPlace('');
    setLink('');
  }, [open]);

  const draft = { kind, title, date, time, place, link };
  const errors = validateReport(draft, todayKey);
  const valid = Object.keys(errors).length === 0;

  return (
    <Sheet open={open} onClose={onClose} label={t('sheetTitle')} frame>
      <form
        className="ps-form"
        onSubmit={(ev) => {
          ev.preventDefault();
          if (!valid || busy || kind === undefined) return;
          onSubmit({ kind, title, date, time, place, link });
        }}
      >
        <h2 className="ps-form__title">{t('sheetTitle')}</h2>
        <p className="ps-form__sub">{t('sheetSub')}</p>

        <fieldset className="ps-fld">
          <legend>
            {t('kind')}
            <em aria-label={t('required')}>*</em>
          </legend>
          <ChipRow wrap role="radiogroup">
            {REPORT_KINDS.map((k) => (
              <Chip key={k} role="radio" selected={kind === k} aria-checked={kind === k} onClick={() => setKind(k)}>
                {t(KIND_KEY[k])}
              </Chip>
            ))}
          </ChipRow>
        </fieldset>

        <label className="ps-fld">
          <span>
            {t('fieldTitle')}
            <em aria-label={t('required')}>*</em>
          </span>
          <input
            className="ps-inp"
            value={title}
            maxLength={REPORT_TITLE_MAX}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>

        <div className="ps-fld ps-fld--row">
          <label>
            <span>
              {t('fieldDate')}
              <em aria-label={t('required')}>*</em>
            </span>
            <input
              className="ps-inp"
              type="date"
              min={todayKey}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label>
            <span>{t('fieldTime')}</span>
            <input className="ps-inp" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
        </div>

        <label className="ps-fld">
          <span>{t('fieldPlace')}</span>
          <input
            className="ps-inp"
            value={place}
            maxLength={REPORT_PLACE_MAX}
            onChange={(e) => setPlace(e.target.value)}
          />
        </label>

        <label className="ps-fld">
          <span>
            {t('fieldLink')}
            <em aria-label={t('required')}>*</em>
          </span>
          <input
            className="ps-inp"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            placeholder={t('linkPlaceholder')}
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
        </label>

        <p className="ps-notice">{t('notice')}</p>
        <div className="ps-cta">
          <CommonButton type="submit" disabled={!valid || busy}>
            {t('submit')}
          </CommonButton>
        </div>
      </form>
    </Sheet>
  );
}
