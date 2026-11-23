'use client';

import { useTranslations } from 'next-intl';
import { SettingHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

export function MySubscriptionSettingHeader() {
  const t = useTranslations('mySubscriptionSetting');
  return <SettingHeader title={t('title')} onBack={goBack} />;
}
