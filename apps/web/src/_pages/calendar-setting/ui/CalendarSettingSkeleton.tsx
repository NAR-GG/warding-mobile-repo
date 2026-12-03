'use client';

import { useTranslations } from 'next-intl';
import { CommonButton, SettingHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';
import { SkeletonBox } from '@/shared/ui';

/**
 * 캘린더 설정 라우트 로딩. 설정값은 마운트 뒤 브리지로 읽는다 — 카드의 제목·설명·'완료' 는 고정
 * 문구라 그대로 두고, 값이 들어가는 라디오 두 줄만 박스다(실제 카드 클래스 `pref-*` 사용).
 */
export function CalendarSettingSkeleton() {
  const t = useTranslations('calendarSetting');
  return (
    <>
      <SettingHeader title={t('title')} onBack={goBack} />
      <section className="account-card pref-section">
        <div className="pref-card">
          <p className="pref-title">{t('weekStartTitle')}</p>
          <p className="pref-desc">{t('weekStartDesc')}</p>
          <div className="pref-radios" aria-hidden="true">
            {[0, 1].map((i) => (
              <div key={i} className="pref-radio" style={{ cursor: 'default' }}>
                <SkeletonBox w={20} h={20} r={10} />
                <SkeletonBox w={48} h={21} />
              </div>
            ))}
          </div>
        </div>
      </section>
      <div className="pref-done">
        <CommonButton variant="light" disabled>
          {t('done')}
        </CommonButton>
      </div>
    </>
  );
}
