'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

/** 일정 헤더. 경계를 클라이언트로 둔 이유는 `NoticeListHeader` 와 같다. */
export function ScheduleHeader({ trailing }: { trailing?: ReactNode }) {
  const t = useTranslations('schedule');
  return <DetailHeader title={t('title')} onBack={goBack} trailing={trailing} />;
}
