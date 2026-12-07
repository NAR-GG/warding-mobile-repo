'use client';

import { useTranslations } from 'next-intl';
import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

export function SubscriptionSettingsHeader() {
  const t = useTranslations('subscriptionSettings');
  return <DetailHeader title={t('title')} onBack={goBack} />;
}
