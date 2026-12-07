'use client';

import { useTranslations } from 'next-intl';
import { CommonButton } from 'warding-ui';

import { SkeletonBox } from '@/shared/ui';

import { ProfileEditHeader } from './ProfileEditHeader';

/**
 * 프로필 수정 로딩. 실제 폼과 같은 클래스(`pe-*`)로 쌓고, 고정 문구·하단 '완료' 는 그대로 두며
 * 값(사진·입력값·팀 로고/이름·하트)만 박스로 채운다.
 */
export function ProfileEditSkeleton() {
  const t = useTranslations('profileEdit');
  return (
    <>
      <ProfileEditHeader />
      <div className="pe-avatar" aria-hidden="true">
        <SkeletonBox w={113} h={113} r={57} />
        <span className="pe-avatar__edit" style={{ cursor: 'default' }} />
      </div>

      <div className="pe-fields">
        <div className="pe-field">
          <span className="pe-field__label">{t('nameLabel')}</span>
          <SkeletonBox w="full" h={55} r={10} />
        </div>
        <div className="pe-field pe-field--tag">
          <span className="pe-field__label">{t('tagLabel')}</span>
          <SkeletonBox w="full" h={55} r={10} />
        </div>
      </div>

      <div className="pe-cheer">
        <div className="pe-cheer__text">
          <p className="pe-cheer__title">{t('cheerSetting')}</p>
          <p className="pe-cheer__desc">{t('cheerDesc1')}</p>
          <p className="pe-cheer__desc">{t('cheerDesc2')}</p>
        </div>
        <div className="pe-cheer__logo">
          <span className="skeleton" aria-hidden="true" />
        </div>
      </div>

      <ul className="pe-teams" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <li key={i}>
            <div className="pe-team" style={{ cursor: 'default' }}>
              <span className="pe-team__who">
                <SkeletonBox w={33} h={33} r={17} />
                <SkeletonBox w={i % 2 === 0 ? 40 : 120} h={16} />
              </span>
              <span className="pe-team__heart">
                <SkeletonBox w={20} h={20} r={10} />
              </span>
            </div>
          </li>
        ))}
      </ul>

      <div className="pe-bottom">
        <CommonButton variant="light" disabled>
          {t('done')}
        </CommonButton>
      </div>
    </>
  );
}
