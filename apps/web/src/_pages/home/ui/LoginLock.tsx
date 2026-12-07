'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

import { requestNavigate } from '@/shared/bridge';

export function LoginLock({ children, message }: { children: ReactNode; message?: string }) {
  const t = useTranslations('home');
  return (
    <div className="hm-lock">
      <div className="hm-lock__blur" aria-hidden="true" inert>
        {children}
      </div>
      <div className="hm-lock__cta">
        {message !== undefined ? <p className="hm-lock__msg">{message}</p> : null}
        <button type="button" className="hm-empty__btn hm-lock__btn" onClick={() => requestNavigate('login')}>
          {t('loginButton')}
        </button>
      </div>
    </div>
  );
}
