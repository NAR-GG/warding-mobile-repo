import type { ReactNode } from 'react';

import { SkeletonBox } from '@/shared/ui';

import { NotificationsHeader } from './NotificationsHeader';

/** 한 줄 높이(시안 px)를 지키고 막대는 세로 가운데에 둔다. */
function Line({ lh, mt = 0, children }: { lh: number; mt?: number; children: ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        height: `calc(${lh} * var(--scale))`,
        marginTop: mt === 0 ? undefined : `calc(${mt} * var(--scale))`,
      }}
    >
      {children}
    </div>
  );
}

/**
 * 알림을 받는 동안 보이는 화면. 실제 카드(`noti-card`)와 같은 뼈대 —
 * 아이콘 자리 44, 제목 24 줄, 본문 13/1.45, 시각 12/1.45 를 줄 높이대로 쌓는다.
 */
export function NotificationsSkeleton() {
  return (
    <>
      <NotificationsHeader unreadCount={1} />
      <ul className="noti-list" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <li key={i} className="noti-card">
            <span className="noti-card__icon-box">
              <SkeletonBox w={26} h={26} r={13} />
            </span>
            <div className="noti-card__text">
              <Line lh={24}>
                <SkeletonBox w={64} h={15} />
              </Line>
              <Line lh={18.85} mt={4}>
                <SkeletonBox w={170} h={13} />
              </Line>
              <Line lh={17.4} mt={4}>
                <SkeletonBox w={110} h={12} />
              </Line>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
