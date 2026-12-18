'use client';

import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

export function AdDraftHeader() {
  return <DetailHeader title="광고 이미지 만들기" onBack={goBack} />;
}
