'use client';

import { NotificationCenterHeader } from '@/widgets/notification-center';

export function SubscriptionFeedHeader({
  onClear,
  onToggleUnread,
  unreadOnly,
  onTabChange,
}: {
  onClear?: () => void;
  onToggleUnread?: () => void;
  unreadOnly?: boolean;
  onTabChange?: () => void;
}) {
  return (
    <NotificationCenterHeader
      active="alarm"
      onClear={onClear}
      onToggleUnread={onToggleUnread}
      unreadOnly={unreadOnly}
      onTabChange={onTabChange}
    />
  );
}
