'use client';

import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

/** 계정 설정 헤더. 클라이언트 경계인 이유는 `NoticeHeader` 주석 참고. */
export function AccountSettingHeader() {
  return <DetailHeader title="계정 설정" onBack={goBack} />;
}
