'use client';

import { useTranslations } from 'next-intl';
import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

/** 광고 안내 헤더. 클라이언트 경계인 이유는 `NoticeHeader` 주석 참고. */
export function AdGuideHeader() {
  const t = useTranslations('adGuide');
  return <DetailHeader title={t('title')} onBack={goBack} />;
}
