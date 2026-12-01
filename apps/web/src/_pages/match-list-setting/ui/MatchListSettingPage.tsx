'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { CommonButton, SettingHeader } from 'warding-ui';

import { goBack, usePref } from '@/shared/bridge';
import { PrefCardSkeleton } from '@/shared/ui';

/**
 * 마이페이지 '경기리스트 설정' — 열여섯 번째 웹뷰 전환 화면. 스포 방지 카드
 * 켜기/끄기 하나다. 읽기·쓰기 방식은 캘린더 설정과 같다(`usePref`).
 */
export function MatchListSettingPage() {
  const t = useTranslations('matchListSetting');
  const { value: saved, error, save } = usePref('spoilerPrevention');
  const [picked, setPicked] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const savedOn = saved === null ? null : saved === 'true';
  const current = picked ?? savedOn;
  const dirty = picked !== null && picked !== savedOn;

  async function onDone() {
    if (picked === null) return;
    setSaving(true);
    setFailed(false);
    const ok = await save(String(picked));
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
        <PrefCardSkeleton rows={1} />
      ) : (
        <section className="account-card pref-section">
          <div className="pref-card">
            <div className="pref-toggle-row">
              <p className="pref-title pref-title--ellipsis">{t('spoilerTitle')}</p>
              <button
                type="button"
                role="switch"
                aria-checked={current}
                aria-label={t('spoilerTitle')}
                className={`pref-switch${current ? ' pref-switch--on' : ''}`}
                onClick={() => setPicked(!current)}
              />
            </div>
            <p className="pref-desc">{t('spoilerDesc')}</p>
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
