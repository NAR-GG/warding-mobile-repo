'use client';

import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

export function MySubscriptionSettingHeader() {
  return <DetailHeader title="마이 구독 설정" onBack={goBack} />;
}
