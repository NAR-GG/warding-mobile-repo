'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { CommonButton } from 'warding-ui';

import { withdraw } from '@/shared/bridge';
import { useSnackBar } from '@/shared/ui';

/**
 * 와딩 회원 탈퇴하기 — **누르는 즉시 탈퇴된다**(Dart 와 같다. 안내를 이미
 * 화면에서 했으므로 별도 확인이 없다). 호출과 로컬 정리는 네이티브가 한다.
 * 성공하면 로그인 화면으로 가며 웹뷰가 사라지므로 성공 후 처리는 없다.
 */
export function WithdrawButton() {
  const t = useTranslations('withdraw');
  const [pending, setPending] = useState(false);
  // 네이티브는 실패를 `SnackBar(l.withdrawFailed)` 로 알린다.
  const { snack, show } = useSnackBar();

  async function onClick() {
    if (pending) return;
    setPending(true);
    try {
      await withdraw();
    } catch {
      show(t('failed'));
      setPending(false);
    }
  }

  return (
    <div className="withdraw-submit">
      {snack}
      <CommonButton variant="light" disabled={pending} onClick={onClick}>
        {t('submit')}
      </CommonButton>
    </div>
  );
}
