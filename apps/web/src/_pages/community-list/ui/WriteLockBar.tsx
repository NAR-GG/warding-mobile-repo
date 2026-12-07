'use client';

import { useTranslations } from 'next-intl';

import { requestNavigate } from '@/shared/bridge';

/**
 * 쓰기 권한이 없는 비로그인 상태에서 글쓰기 FAB 자리에 대신 놓는 바(Dart `WriteLockBar`).
 *
 * 버튼만 숨기면 왜 못 쓰는지 모른다 — 이유와 다음에 할 행동(로그인)을 같이 준다. 위치는
 * 네이티브와 같다: 좌우 16, 아래 122(하단 네비 위).
 */
export function WriteLockBar() {
  const t = useTranslations('community.list');
  return (
    <div className="write-lock">
      <img className="write-lock__icon" src="/icons/lock-off.svg" alt="" />
      <span className="write-lock__title">{t('guestWrite')}</span>
      <button type="button" className="write-lock__action" onClick={() => requestNavigate('login')}>
        {t('loginRequired')}
      </button>
    </div>
  );
}
