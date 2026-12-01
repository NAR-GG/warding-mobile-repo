'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { CommonButton, SettingHeader } from 'warding-ui';

import { goBack, usePref } from '@/shared/bridge';
import { PrefCardSkeleton } from '@/shared/ui';

const OPTIONS = [
  { value: 'monday', labelKey: 'monday' },
  { value: 'sunday', labelKey: 'sunday' },
] as const;

/**
 * 마이페이지 '캘린더 설정' — 열다섯 번째 웹뷰 전환 화면.
 *
 * 설정이 기기 로컬 저장소에 있어 SSR 이 아니라 마운트 뒤 브리지(`getPref`)로
 * 읽는다. 문구·동작은 Dart `CalendarSettingScreen` 과 같다 — 바뀐 값이 있을
 * 때만 '완료' 가 켜지고, 저장하면 닫는다.
 */
export function CalendarSettingPage() {
  const t = useTranslations('calendarSetting');
  const { value: saved, error, save } = usePref('calendarWeekStart');
  const [picked, setPicked] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const current = picked ?? saved;
  const dirty = picked !== null && picked !== saved;

  async function onDone() {
    if (picked === null) return;
    setSaving(true);
    setFailed(false);
    const ok = await save(picked);
    if (ok) goBack();
    else {
      setFailed(true);
      setSaving(false);
    }
  }

  return (
    <>
      <SettingHeader title={t('title')} onBack={goBack} />
      {error ? (
        <p className="activity-empty">{t('loadFailed')}</p>
      ) : current === null ? (
        <PrefCardSkeleton />
      ) : (
        <section className="account-card pref-section">
          <div className="pref-card">
            <p className="pref-title">{t('weekStartTitle')}</p>
            <p className="pref-desc">{t('weekStartDesc')}</p>
            <div role="radiogroup" className="pref-radios">
              {OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={current === o.value}
                  className={`pref-radio${current === o.value ? ' pref-radio--on' : ''}`}
                  onClick={() => setPicked(o.value)}
                >
                  <span className="pref-radio__dot" aria-hidden="true" />
                  <span>{t(o.labelKey)}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}
      {failed ? (
        <p className="account-error" role="alert">
          {t('saveFailed')}
        </p>
      ) : null}
      <div className="pref-done">
        <CommonButton variant="light" disabled={!dirty || saving} onClick={onDone}>
          {t('done')}
        </CommonButton>
      </div>
    </>
  );
}
