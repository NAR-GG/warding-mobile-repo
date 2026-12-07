'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { CommonButton, ConfirmDialog } from 'warding-ui';

import { signOut } from '@/shared/bridge';

/**
 * 로그아웃 — 확인 후 네이티브에 맡긴다.
 *
 * 토큰·소셜 SDK·분석 식별이 네이티브에 있어 웹이 직접 못 한다. 성공하면
 * 네이티브가 로그인 화면으로 가며 웹뷰가 사라지므로 **성공 후 처리를 두지
 * 않는다.** 문구는 Dart l10n(`logoutConfirm*`)과 같다.
 */
export function LogoutButton({ email }: { email: string }) {
  const t = useTranslations('accountSetting');
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function confirm() {
    setPending(true);
    try {
      await signOut();
    } catch {
      setFailed(true);
      setOpen(false);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className="account-logout">
        <CommonButton
          variant="logout"
          onClick={() => {
            setFailed(false);
            setOpen(true);
          }}
        >
          {t('logout')}
        </CommonButton>
      </div>
      {failed ? (
        <p className="account-error" role="alert">
          {t('logoutFailed')}
        </p>
      ) : null}
      <ConfirmDialog
        open={open}
        title={t('confirmTitle')}
        message={t('confirmMessage', { email })}
        confirmLabel={t('confirmButton')}
        pending={pending}
        onCancel={() => setOpen(false)}
        onConfirm={confirm}
      />
    </>
  );
}
