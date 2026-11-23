'use client';

import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

/** 프로필 수정 헤더. */
export function ProfileEditHeader() {
  return <DetailHeader title="프로필 수정" onBack={goBack} />;
}
