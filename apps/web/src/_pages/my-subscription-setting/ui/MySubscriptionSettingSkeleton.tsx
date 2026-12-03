'use client';

import { useTranslations } from 'next-intl';
import { CommonButton } from 'warding-ui';

import { SkeletonBox } from '@/shared/ui';

import { MySubscriptionSettingHeader } from './MySubscriptionSettingHeader';

/**
 * 마이 구독 설정 로딩. '구독 관리' 카드와 '알림 세부 설정' 탭·토글 라벨은 고정 문구라 실제와 같은
 * 클래스(`ss-*`)로 그대로 그리고, 팀 로고·이름·토글 스위치만 박스다. 하단 '완료' 도 실제 자리에 둔다.
 */
export function MySubscriptionSettingSkeleton() {
  const t = useTranslations('mySubscriptionSetting');
  return (
    <>
      <MySubscriptionSettingHeader />
      <section className="ss-manage">
        <h2 className="ss-label">{t('manage')}</h2>
        <div className="ss-manage__card">
          <span className="ss-manage__row">
            <span className="ss-manage__title">{t('manageTeamPlayer')}</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="ss-manage__chev" src="/icons/chevron-right.svg" alt="" />
          </span>
          <span className="ss-manage__desc">{t('manageDesc')}</span>
        </div>
      </section>

      <section className="ss-detail">
        <h2 className="ss-label">{t('alarmDetail')}</h2>
        <div className="ss-ctabs">
          <span className="ss-ctab ss-ctab--on">{t('tabTeam')}</span>
          <span className="ss-ctab">{t('tabPlayer')}</span>
        </div>
        <div className="ss-panel" aria-hidden="true">
          <div className="ss-block">
            <div className="ss-block__head">
              <SkeletonBox w={33} h={33} r={17} />
              <SkeletonBox w={40} h={16} />
            </div>
            {[t('setStart'), t('setEnd'), t('liveEvent')].map((label) => (
              <div className="ss-row" key={label}>
                <span>{label}</span>
                <SkeletonBox w={34} h={19} r={10} />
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
