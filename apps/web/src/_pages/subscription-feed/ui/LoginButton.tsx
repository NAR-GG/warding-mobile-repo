'use client';

import { requestNavigate } from '@/shared/bridge';

/** 비회원 로그인 유도 — 기존 `navigate('login')` 메시지를 쓴다. */
export function LoginButton() {
  return (
    <button type="button" className="sf-login" onClick={() => requestNavigate('login')}>
      로그인
    </button>
  );
}
