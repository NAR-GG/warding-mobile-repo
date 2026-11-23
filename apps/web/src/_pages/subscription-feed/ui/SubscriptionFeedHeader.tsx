'use client';

import { useTranslations } from 'next-intl';

import { WebLink } from '@/shared/ui';

/**
 * 마이구독 헤더 — 좌측 타이틀, 우측 [비우기, 설정] 아이콘.
 *
 * 탭 화면이라 뒤로가기가 없다. 설정은 같은 웹의 `/subscription-settings` 로
 * 이어지므로 브리지를 거치지 않는다.
 */
export function SubscriptionFeedHeader({ onClear }: { onClear?: () => void }) {
  const t = useTranslations('subscriptionFeed');
  return (
    <header className="sf-header">
      <h1 className="sf-header__title">{t('title')}</h1>
      <div className="sf-header__actions">
        {onClear === undefined ? null : (
          <button type="button" className="sf-header__btn" aria-label={t('deleteAll')} onClick={onClear}>
            <svg viewBox="0 0 24 24" fill="none" width="100%" height="100%">
              <path
                d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
        <WebLink href="/subscription-settings" className="sf-header__btn" aria-label={t('settings')}>
          <svg viewBox="0 0 24 24" fill="none" width="100%" height="100%">
            <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
            <path
              d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </WebLink>
      </div>
    </header>
  );
}
