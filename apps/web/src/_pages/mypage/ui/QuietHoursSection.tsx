'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { QuietHours } from 'warding-api';

import { requestNavigate } from '@/shared/bridge';
import { Switch } from '@/shared/ui';

import { saveQuietHoursAction } from '../api/actions';
import { attemptQuietSave, guardQuietSave, settleQuietSave } from '../lib/quietHoursSave';
import { QuietHoursTimeSheet } from './QuietHoursTimeSheet';

/**
 * 일반 설정 — 방해 금지 모드. 문구·동작은 Dart `QuietHoursSection` 과 같다.
 *
 * 서버에 저장하는 설정이라 로그인 회원에게만 그린다(`initial` 이 null 이면 숨김).
 * 낙관적으로 바꾸고 실패하면 되돌린다 — 화면이 저장된 것처럼 남으면 사용자가
 * 잠자기가 켜졌다고 착각한다. 저장 중에는 토글·시각을 막아 요청이 겹치지 않게 한다.
 */
export function QuietHoursSection({ initial }: { initial: QuietHours | null }) {
  const t = useTranslations('mypage');
  const [settings, setSettings] = useState<QuietHours | null>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picker, setPicker] = useState<'start' | 'end' | null>(null);

  if (settings === null) return null;

  async function save(next: QuietHours) {
    const guard = guardQuietSave(saving, next);
    if (guard === 'skip') return;
    if (guard === 'sameTime') {
      setError(t('quietSameTime'));
      return;
    }
    const previous = settings;
    setSettings(next);
    setSaving(true);
    setError(null);
    const r = await attemptQuietSave(saveQuietHoursAction, next);
    setSaving(false);
    const settled = settleQuietSave(previous, r);
    setSettings(settled.settings);
    if (settled.login) requestNavigate('login');
    else if (settled.failed) setError(t('quietSaveFailed'));
  }

  return (
    <section className="mpg-section">
      <h2 className="mpg-label">{t('generalSetting')}</h2>
      <div className="mpg-card">
        <div className="mpg-toggle">
          <div className="mpg-toggle__head">
            <span className="mpg-title">{t('quietTitle')}</span>
            <Switch
              checked={settings.enabled}
              label={t('quietTitle')}
              onChange={(v) => {
                if (!saving) void save({ ...settings, enabled: v });
              }}
            />
          </div>
          <p className="mpg-desc">{t('quietDesc')}</p>
          {settings.enabled ? (
            <div className="mpg-time-rows">
              <TimeRow
                label={t('quietStart')}
                value={settings.start}
                disabled={saving}
                onOpen={() => setPicker('start')}
              />
              <TimeRow
                label={t('quietEnd')}
                value={settings.end}
                disabled={saving}
                onOpen={() => setPicker('end')}
              />
            </div>
          ) : null}
          {error !== null ? (
            <p className="mpg-error" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </div>
      <QuietHoursTimeSheet
        open={picker !== null}
        title={picker === 'end' ? t('quietEndTitle') : t('quietStartTitle')}
        initial={picker === 'end' ? settings.end : settings.start}
        onClose={() => setPicker(null)}
        onSave={(v) => {
          const which = picker;
          setPicker(null);
          if (which === 'start') void save({ ...settings, start: v });
          else if (which === 'end') void save({ ...settings, end: v });
        }}
      />
    </section>
  );
}

/** 시각 표기 — `오전 1:00`(Dart `_label`). 12시간제로 칩·시트를 맞춘다. */
function TimeRow({
  label,
  value,
  disabled,
  onOpen,
}: {
  label: string;
  value: string;
  disabled: boolean;
  onOpen: () => void;
}) {
  const t = useTranslations('mypage');
  const [h = '0', m = '0'] = value.split(':');
  const hour = Number(h);
  const text = `${hour < 12 ? t('quietAm') : t('quietPm')} ${hour % 12 === 0 ? 12 : hour % 12}:${m.padStart(2, '0')}`;
  return (
    <button type="button" className="mpg-time-row" disabled={disabled} onClick={onOpen}>
      <span>{label}</span>
      <span className="mpg-time">
        {text}
        <i className="mpg-time__chev" aria-hidden="true" />
      </span>
    </button>
  );
}
