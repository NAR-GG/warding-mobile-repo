'use client';

import { useTranslations } from 'next-intl';
import { SettingHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';
import { PrefCardSkeleton } from '@/shared/ui';

/** 경기리스트 설정 라우트 로딩. */
export function MatchListSettingSkeleton() {
  const t = useTranslations('matchListSetting');
  return (
    <>
      <SettingHeader title={t('title')} onBack={goBack} />
      <PrefCardSkeleton rows={1} />
    </>
  );
}
