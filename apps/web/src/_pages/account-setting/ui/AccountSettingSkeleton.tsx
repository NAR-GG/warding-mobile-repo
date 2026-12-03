'use client';

import { useTranslations } from 'next-intl';
import { CommonButton } from 'warding-ui';

import { SkeletonBox } from '@/shared/ui';

import { AccountSettingHeader } from './AccountSettingHeader';

/**
 * 계정 설정을 받는 동안 보이는 화면. 헤더·고정 라벨·로그아웃 버튼은 실제와 같고
 * 값(닉네임·이메일)만 박스다. 회원탈퇴 행은 값이 없어 그대로 그린다.
 */
export function AccountSettingSkeleton() {
  const t = useTranslations('accountSetting');
  return (
    <>
      <AccountSettingHeader />
      <section className="account-card">
        <div className="account-row">
          <span className="account-row__label">{t('nickname')}</span>
          <SkeletonBox w={96} h={16} />
        </div>
        <div className="account-row">
          <span className="account-row__label">{t('email')}</span>
          <SkeletonBox w={140} h={16} />
        </div>
        <div className="account-row account-row--link">
          <span className="account-row__label">{t('withdraw')}</span>
          <span className="account-row__chevron" aria-hidden="true">
            <svg viewBox="0 0 18 18" fill="none">
              <path
                d="M6.75 13.5L11.25 9L6.75 4.5"
                stroke="#A6A7AB"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </div>
      </section>
      <div className="account-logout">
        <CommonButton variant="logout">{t('logout')}</CommonButton>
      </div>
    </>
  );
}
