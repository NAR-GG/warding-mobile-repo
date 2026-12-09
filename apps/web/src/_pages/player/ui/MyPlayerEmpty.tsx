'use client';

import { useTranslations } from 'next-intl';

import { WebLink } from '@/shared/web-link';

/**
 * "내 선수" 탭의 빈 상태 — 보여 줄 선수가 없을 때 구독으로 안내한다.
 *
 * 로그인했지만 구독한 선수가 없다. 구독 관리(`/subscription-settings`)로 보낸다 — 선수 선택·구독이
 * 거기서 된다(선수 페이지 줄의 "+ 관리" 와 같은 목적지). 비회원은 `PlayerLock` 이 맡는다.
 *
 * 문구 박스·버튼 모양은 구독 피드의 안내(`sf-empty`·`sf-login`)와 같은 전역 스타일을 쓴다.
 */
export function MyPlayerEmpty() {
  const t = useTranslations('player');
  return (
    <div className="pl-tabempty">
      <p className="sf-empty">{t('tabEmpty')}</p>
      <WebLink href="/subscription-settings" className="sf-login">
        {t('tabSubscribe')}
      </WebLink>
    </div>
  );
}
