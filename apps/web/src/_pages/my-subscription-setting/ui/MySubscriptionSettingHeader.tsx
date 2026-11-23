'use client';

import { useTranslations } from 'next-intl';
import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

export function MySubscriptionSettingHeader() {
  const t = useTranslations('mySubscriptionSetting');
  return <DetailHeader title={t('title')} onBack={goBack} />;
}
