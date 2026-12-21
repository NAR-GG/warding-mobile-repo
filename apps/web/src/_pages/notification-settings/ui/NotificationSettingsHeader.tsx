'use client';

import { useTranslations } from 'next-intl';
import { SettingHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

export function NotificationSettingsHeader() {
  const t = useTranslations('notificationSettings');
  return <SettingHeader title={t('title')} onBack={goBack} />;
}
