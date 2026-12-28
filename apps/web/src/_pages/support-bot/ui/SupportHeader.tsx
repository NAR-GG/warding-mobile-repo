'use client';

import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

export function SupportHeader() {
  return <DetailHeader title="문의하기" onBack={goBack} />;
}
