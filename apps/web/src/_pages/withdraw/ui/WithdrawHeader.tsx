'use client';

import { useTranslations } from 'next-intl';
import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

/** 회원 탈퇴 헤더. */
export function WithdrawHeader() {
  const t = useTranslations('withdraw');
  return <DetailHeader title={t('title')} onBack={goBack} backIcon="chevron-left" />;
}
