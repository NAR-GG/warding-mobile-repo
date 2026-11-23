'use client';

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
          로그아웃
        </CommonButton>
      </div>
      {failed ? (
        <p className="account-error" role="alert">
          로그아웃에 실패했습니다. 잠시 후 다시 시도해주세요.
        </p>
      ) : null}
      <ConfirmDialog
        open={open}
        title="로그아웃 하시겠습니까?"
        message={`현재 로그인된 ${email} 계정에서 로그아웃됩니다.`}
        confirmLabel="로그아웃"
        pending={pending}
        onCancel={() => setOpen(false)}
        onConfirm={confirm}
      />
    </>
  );
}
