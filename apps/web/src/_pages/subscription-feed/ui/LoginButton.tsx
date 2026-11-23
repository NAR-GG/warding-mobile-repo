'use client';

import { useTranslations } from 'next-intl';

import { requestNavigate } from '@/shared/bridge';

/** 비회원 로그인 유도 — 기존 `navigate('login')` 메시지를 쓴다. */
export function LoginButton() {
  const t = useTranslations('subscriptionFeed');
  return (
    <button type="button" className="sf-login" onClick={() => requestNavigate('login')}>
      {t('login')}
    </button>
  );
}
