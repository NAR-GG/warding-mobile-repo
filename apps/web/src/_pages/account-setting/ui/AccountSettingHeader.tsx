'use client';

import { useTranslations } from 'next-intl';
import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

/** 계정 설정 헤더. 클라이언트 경계인 이유는 `NoticeHeader` 주석 참고. */
export function AccountSettingHeader() {
  const t = useTranslations('accountSetting');
  return <DetailHeader title={t('title')} onBack={goBack} />;
}
