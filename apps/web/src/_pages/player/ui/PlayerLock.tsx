'use client';

import { useTranslations } from 'next-intl';

import { requestNavigate } from '@/shared/bridge';

export function PlayerLock() {
  const t = useTranslations('mypage');
  return (
    <div className="mpg-lock">
      <button type="button" className="mpg-lock__btn" onClick={() => requestNavigate('login')}>
        {t('loginRequired')}
      </button>
    </div>
  );
}
