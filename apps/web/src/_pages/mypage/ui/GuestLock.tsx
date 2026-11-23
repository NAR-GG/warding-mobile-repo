'use client';

import { useTranslations } from 'next-intl';

import { requestNavigate } from '@/shared/bridge';

/**
 * 비회원 가림막 — Dart `GuestLockOverlay` 와 같다. 본문을 흐리게 가리고 가운데
 * '로그인 후 사용 가능' 버튼이 로그인 화면(네이티브)으로 보낸다. 돌아오면
 * `WebViewScreen` 이 쿠키를 다시 심고 웹을 새로 받으므로 여기서 할 일은 없다.
 */
export function GuestLock() {
  const t = useTranslations('mypage');
  return (
    <div className="mpg-lock">
      <button type="button" className="mpg-lock__btn" onClick={() => requestNavigate('login')}>
        {t('loginRequired')}
      </button>
    </div>
  );
}
