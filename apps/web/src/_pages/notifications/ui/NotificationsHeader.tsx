'use client';

import { useTranslations } from 'next-intl';
import { useTransition } from 'react';

import { NotificationCenterHeader } from '@/widgets/notification-center';

import { markAllRead } from '../api/actions';

export function NotificationsHeader({ unreadCount }: { unreadCount: number }) {
  const t = useTranslations('notifications');
  const [pending, start] = useTransition();

  return (
    <>
      <NotificationCenterHeader active="activity" />
      <div className="nc-readall">
        <button
          type="button"
          className={`noti-readall${unreadCount > 0 ? '' : ' noti-readall--idle'}`}
          onClick={() => start(() => void markAllRead())}
          disabled={pending}
        >
          {t('readAll')}
        </button>
      </div>
    </>
  );
}
