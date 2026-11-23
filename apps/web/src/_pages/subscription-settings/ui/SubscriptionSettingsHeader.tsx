'use client';

import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

export function SubscriptionSettingsHeader() {
  return <DetailHeader title="구독 설정" onBack={goBack} />;
}
