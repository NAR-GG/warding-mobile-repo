'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { QuietHours } from 'warding-api';
import { isSameTime } from 'warding-api';

import { requestNavigate } from '@/shared/bridge';
import { Switch } from '@/shared/ui';

import { saveQuietHoursAction } from '../api/actions';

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

  if (settings === null) return null;

  async function save(next: QuietHours) {
    if (saving) return;
    if (next.enabled && isSameTime(next)) {
      setError(t('quietSameTime'));
      return;
    }
    const previous = settings;
    setSettings(next);
    setSaving(true);
    setError(null);
    const r = await saveQuietHoursAction(next);
    setSaving(false);
    if (r.kind === 'ok') {
      setSettings(r.value);
      return;
    }
    setSettings(previous);
    if (r.kind === 'unauthorized') requestNavigate('login');
    else setError(t('quietSaveFailed'));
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
                onPick={(t) => void save({ ...settings, start: t })}
              />
              <TimeRow
                label={t('quietEnd')}
                value={settings.end}
                disabled={saving}
                onPick={(t) => void save({ ...settings, end: t })}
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
    </section>
  );
}

function TimeRow({
  label,
  value,
  disabled,
  onPick,
}: {
  label: string;
  value: string;
  disabled: boolean;
  onPick: (t: string) => void;
}) {
  return (
    <label className="mpg-time-row">
      <span>{label}</span>
      {/* 5분 단위 — 서버가 5의 배수가 아니면 400 을 준다. */}
      <input
        type="time"
        step={300}
        value={value}
        disabled={disabled}
        className="mpg-time"
        onChange={(e) => {
          if (e.target.value !== '' && e.target.value !== value) onPick(e.target.value);
        }}
      />
    </label>
  );
}
