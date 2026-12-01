'use client';

import { useTranslations } from 'next-intl';
import { SettingHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';
import { PrefCardSkeleton } from '@/shared/ui';

/** 캘린더 설정 라우트 로딩. 설정값은 마운트 뒤 브리지로 읽으므로 카드 자리만 채운다. */
export function CalendarSettingSkeleton() {
  const t = useTranslations('calendarSetting');
  return (
    <>
      <SettingHeader title={t('title')} onBack={goBack} />
      <PrefCardSkeleton />
    </>
  );
}
