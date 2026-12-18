'use client';

import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

export function AdDraftHeader() {
  return <DetailHeader title="AI 광고 만들기" onBack={goBack} />;
}
