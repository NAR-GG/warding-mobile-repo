'use client';

import { useTranslations } from 'next-intl';
import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

/** 응원 광고 신청 헤더. */
export function CheerAdHeader() {
  const t = useTranslations('cheerAd');
  return <DetailHeader title={t('title')} onBack={goBack} />;
}
