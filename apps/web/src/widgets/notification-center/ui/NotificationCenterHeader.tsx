'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';
import { DetailHeader, DropdownMenu, SegmentedControl } from 'warding-ui';

import { goBack, pushWebDepth } from '@/shared/bridge';
import { WebLink } from '@/shared/web-link';

const ROUTES = { alarm: '/subscription-feed', activity: '/notifications' } as const;

export type NotificationCenterTab = keyof typeof ROUTES;

export function NotificationCenterHeader({
  active,
  onClear,
  onToggleUnread,
  unreadOnly = false,
  onTabChange,
}: {
  active: NotificationCenterTab;
  onClear?: () => void;
  onToggleUnread?: () => void;
  unreadOnly?: boolean;
  onTabChange?: () => void;
}) {
  const t = useTranslations('notificationCenter');
  const tFeed = useTranslations('subscriptionFeed');
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const hasMenu = onClear !== undefined || onToggleUnread !== undefined;

  const gearImg = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/icons/settings-44.svg" alt="" />
  );

  function pick(key: string) {
    setMenuOpen(false);
    if (key === 'settings') {
      pushWebDepth();
      router.push('/notification-settings');
    } else if (key === 'delete') onClear?.();
    else if (key === 'unread') onToggleUnread?.();
  }

  return (
    <>
      <DetailHeader
        title={t('title')}
        onBack={goBack}
        backIcon="chevron-left"
        trailing={
          hasMenu ? (
            <div className="nc-gear-wrap">
              <button
                type="button"
                className="nc-gear"
                data-wd-menu-trigger
                aria-label={tFeed('moreAria')}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((v) => !v)}
              >
                {gearImg}
              </button>
              <DropdownMenu
                open={menuOpen}
                className="nc-gear-menu"
                label={tFeed('moreAria')}
                value={unreadOnly ? 'unread' : ''}
                onSelect={pick}
                onClose={closeMenu}
                items={[
                  { key: 'settings', label: tFeed('menuSettings'), icon: <BellPlusIcon /> },
                  ...(onClear === undefined ? [] : [{ key: 'delete', label: tFeed('menuDelete'), icon: <BellOffIcon /> }]),
                  ...(onToggleUnread === undefined ? [] : [{ key: 'unread', label: tFeed('menuUnread'), icon: <BellDotIcon /> }]),
                ]}
              />
            </div>
          ) : (
            <WebLink href="/subscription-settings" className="nc-gear" aria-label={tFeed('settings')}>
              {gearImg}
            </WebLink>
          )
        }
      />
      <div className="nc-tabs">
        <SegmentedControl
          label={t('tabsAria')}
          value={active}
          options={[
            { key: 'alarm', label: t('tabAlarm') },
            { key: 'activity', label: t('tabActivity') },
          ]}
          onChange={(key) => {
            if (key === active || !(key in ROUTES)) return;
            onTabChange?.();
            router.replace(ROUTES[key as NotificationCenterTab], { scroll: false });
          }}
        />
      </div>
    </>
  );
}

const svg = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

function BellPlusIcon() {
  return (
    <svg {...svg}>
      <path d="M10.268 21a2 2 0 0 0 3.464 0M15 8h6M18 5v6M20.002 14.464a9 9 0 0 0 .798 1.036A1 1 0 0 1 20 17H4a1 1 0 0 1-.74-1.673C4.59 13.956 6 12.499 6 8a6 6 0 0 1 8.75-5.332" />
    </svg>
  );
}

function BellOffIcon() {
  return (
    <svg {...svg}>
      <path d="M10.268 21a2 2 0 0 0 3.464 0M17 17H4a1 1 0 0 1-.74-1.673C4.59 13.956 6 12.499 6 8a6 6 0 0 1 .258-1.742M8.668 3.01A6 6 0 0 1 18 8c0 2.687.77 4.653 1.707 6.05M2 2l20 20" />
    </svg>
  );
}

function BellDotIcon() {
  return (
    <svg {...svg}>
      <path d="M10.268 21a2 2 0 0 0 3.464 0M13.916 2.314A6 6 0 0 1 18 8c0 4.499 1.411 5.956 2.738 7.327A1 1 0 0 1 20 17H4a1 1 0 0 1-.74-1.673C4.59 13.956 6 12.499 6 8a6 6 0 0 1 7.916-5.686" />
      <circle cx="18" cy="4" r="3" />
    </svg>
  );
}
