'use client';

import { SkeletonBox } from '@/shared/ui';

import { SubscriptionFeedHeader } from './SubscriptionFeedHeader';

/** 줄 높이(lh)만큼 자리를 잡고 박스는 세로 가운데에 둔다. */
function Line({ w, h, lh, mt = 0 }: { w: number | 'full'; h: number; lh: number; mt?: number }) {
  return (
    <div
      style={{
        height: `calc(${lh} * var(--scale))`,
        marginTop: mt === 0 ? undefined : `calc(${mt} * var(--scale))`,
        display: 'flex',
        alignItems: 'center',
      }}
    >
      <SkeletonBox w={w} h={h} />
    </div>
  );
}

function CardSkeleton({ titleW }: { titleW: number }) {
  return (
    <li className="noti-card">
      <span className="noti-card__icon-box">
        <SkeletonBox w={26} h={26} r={6} />
      </span>
      <div className="noti-card__text">
        <Line w={titleW} h={15} lh={24} />
        <Line w="full" h={13} lh={18.85} mt={4} />
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'calc(4 * var(--scale))' }}>
          <div style={{ height: 'calc(17.4 * var(--scale))', display: 'flex', alignItems: 'center' }}>
            <SkeletonBox w={80} h={12} />
          </div>
          <div style={{ height: 'calc(17.4 * var(--scale))', display: 'flex', alignItems: 'center' }}>
            <SkeletonBox w={48} h={12} />
          </div>
        </div>
      </div>
    </li>
  );
}

function DateHeader() {
  return (
    <li className="sf-date">
      <Line w={56} h={14} lh={19.6} />
    </li>
  );
}

/**
 * 마이 구독 로딩 화면 — 헤더(제목·비우기·설정)·필터 칩 줄·날짜 헤더·알림 카드가 실제와 같은
 * 클래스(`sf-*`·`noti-*`)다. 알림 권한 배너는 앱에 물어야 뜨므로 넣지 않는다.
 */
export function SubscriptionFeedSkeleton() {
  return (
    <>
      <SubscriptionFeedHeader onClear={() => {}} />

      <div className="sf-chips" aria-hidden="true">
        <SkeletonBox w={57} h={34} r={17} />
        <SkeletonBox w={85} h={34} r={17} />
        <SkeletonBox w={85} h={34} r={17} />
        <SkeletonBox w={110} h={34} r={17} />
        <SkeletonBox w={85} h={34} r={17} />
      </div>

      <ul className="noti-list" aria-hidden="true">
        <DateHeader />
        {[150, 120, 170].map((w, i) => (
          <CardSkeleton key={i} titleW={w} />
        ))}
        <DateHeader />
        {[130, 160, 110].map((w, i) => (
          <CardSkeleton key={i} titleW={w} />
        ))}
      </ul>
    </>
  );
}
