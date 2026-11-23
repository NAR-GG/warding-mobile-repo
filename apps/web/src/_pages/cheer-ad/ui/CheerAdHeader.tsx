'use client';

import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

/** 응원 광고 신청 헤더. */
export function CheerAdHeader() {
  return <DetailHeader title="응원 광고 신청" onBack={goBack} />;
}
