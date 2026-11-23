'use client';

import { useTranslations } from 'next-intl';
import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

/** 프로필 수정 헤더. */
export function ProfileEditHeader() {
  const t = useTranslations('profileEdit');
  return <DetailHeader title={t('title')} onBack={goBack} />;
}
