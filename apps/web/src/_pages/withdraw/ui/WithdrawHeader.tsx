'use client';

import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

/** 회원 탈퇴 헤더. */
export function WithdrawHeader() {
  return <DetailHeader title="회원 탈퇴" onBack={goBack} />;
}
