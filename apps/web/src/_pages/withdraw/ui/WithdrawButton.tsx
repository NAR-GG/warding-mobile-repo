'use client';

import { useState } from 'react';
import { CommonButton } from 'warding-ui';

import { withdraw } from '@/shared/bridge';

/**
 * 와딩 회원 탈퇴하기 — **누르는 즉시 탈퇴된다**(Dart 와 같다. 안내를 이미
 * 화면에서 했으므로 별도 확인이 없다). 호출과 로컬 정리는 네이티브가 한다.
 * 성공하면 로그인 화면으로 가며 웹뷰가 사라지므로 성공 후 처리는 없다.
 */
export function WithdrawButton() {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function onClick() {
    if (pending) return;
    setPending(true);
    setFailed(false);
    try {
      await withdraw();
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <div className="withdraw-submit">
      {failed ? (
        <p className="account-error" role="alert">
          회원탈퇴에 실패했습니다. 잠시 후 다시 시도해주세요.
        </p>
      ) : null}
      <CommonButton variant="light" disabled={pending} onClick={onClick}>
        와딩 회원 탈퇴하기
      </CommonButton>
    </div>
  );
}
