'use client';

import { useTransition } from 'react';
import { type MemberNotification, postId } from 'warding-api';

import { pushWebDepth } from '@/shared/bridge';
import { NotificationSwipeRow } from '@/widgets/notification-card';

import { markRead, removeNotification } from '../api/actions';

/**
 * 커뮤니티 알림 한 줄 — 탭하면 글 상세로, 좌스와이프하면 삭제.
 * 제스처·카드는 `widgets/notification-card` 가 맡고 여기는 이동·읽음만 정한다.
 */
export function NotificationRow({
  notification,
  now,
}: {
  notification: MemberNotification;
  now: Date;
}) {
  const [, start] = useTransition();
  const target = postId(notification);

  return (
    <NotificationSwipeRow
      notification={notification}
      now={now}
      // 원글이 없는 알림(공지·제재 등)은 이동할 곳이 없다.
      openable={target !== null}
      onOpen={() => {
        start(() => markRead(notification.id));
        if (target === null) return;
        pushWebDepth();
        window.location.assign(`/community/post/${target}`);
      }}
      onDelete={() => removeNotification(notification.id)}
    />
  );
}
