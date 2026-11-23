'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

/** 상단바. 경기 알림 벨은 `bell` 로 받는다(오류 화면은 벨이 없다). */
export function MatchDetailHeader({ bell }: { bell?: ReactNode }) {
  const t = useTranslations('matchDetail');
  const c = useTranslations('common');
  return <DetailHeader title={t('title')} align="start" onBack={goBack} trailing={bell} backLabel={c('back')} />;
}
