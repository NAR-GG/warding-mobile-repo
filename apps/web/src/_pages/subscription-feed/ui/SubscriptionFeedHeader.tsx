'use client';

import { useTranslations } from 'next-intl';

import { WebLink } from '@/shared/web-link';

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
            {/* Flutter `Icons.delete_outline`(Material) */}
            <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
              <path d="M16 9v10H8V9h8m-1.5-6h-5l-1 1H5v2h14V4h-3.5l-1-1zM18 7H6v12c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7z" />
            </svg>
          </button>
        )}
        <WebLink href="/subscription-settings" className="sf-header__btn" aria-label={t('settings')}>
          {/* 네이티브 `assets/icons/settings.svg` — 색은 흰색으로 통일(ColorFilter srcIn) */}
          <span
            className="sf-header__mask"
            aria-hidden="true"
            style={{
              maskImage: 'url(/icons/mypage/settings.svg)',
              WebkitMaskImage: 'url(/icons/mypage/settings.svg)',
            }}
          />
        </WebLink>
      </div>
    </header>
  );
}
