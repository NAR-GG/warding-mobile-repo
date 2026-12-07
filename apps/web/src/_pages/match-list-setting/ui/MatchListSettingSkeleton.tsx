'use client';

import { useTranslations } from 'next-intl';
import { CommonButton, SettingHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';
import { SkeletonBox } from '@/shared/ui';

/**
 * 경기리스트 설정 라우트 로딩. 제목·설명·'완료' 는 고정 문구라 그대로 두고, 값(스위치)만 박스다.
 * 실제 카드 클래스(`pref-*`)를 쓴다.
 */
export function MatchListSettingSkeleton() {
  const t = useTranslations('matchListSetting');
  return (
    <>
      <SettingHeader title={t('title')} onBack={goBack} />
      <section className="account-card pref-section">
        <div className="pref-card">
          <div className="pref-toggle-row">
            <p className="pref-title pref-title--ellipsis">{t('spoilerTitle')}</p>
            <SkeletonBox w={34} h={19} r={10} />
          </div>
          <p className="pref-desc">{t('spoilerDesc')}</p>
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
