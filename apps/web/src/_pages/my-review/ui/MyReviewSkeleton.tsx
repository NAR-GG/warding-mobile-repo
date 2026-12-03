import { SkeletonBox } from '@/shared/ui';

import { MyReviewHeader } from './MyReviewHeader';

/** 리뷰 카드 한 장 — 실제 `ReviewCard` 와 같은 클래스·치수에 텍스트·이미지 자리만 박스로 채운다. */
function CardSkeleton() {
  return (
    <li className="review-card">
      <div style={{ display: 'flex', alignItems: 'center', gap: 'calc(5 * var(--scale))', height: 'calc(17 * var(--scale))' }}>
        <SkeletonBox w={50} h={14} />
        <SkeletonBox w={60} h={14} />
      </div>
      <div className="review-card__author">
        <SkeletonBox w={37} h={37} r={18.5} />
        <SkeletonBox w={16} h={14} />
        <SkeletonBox w={21} h={21} r={10.5} />
        <span style={{ marginLeft: 'auto', display: 'flex' }}>
          <SkeletonBox w={64} h={11} />
        </span>
      </div>
      <SkeletonBox w={87} h={16} />
      <div style={{ height: `calc(18 * var(--scale))`, display: 'flex', alignItems: 'center' }}>
        <SkeletonBox w={120} h={15} />
      </div>
      <div className="review-card__actions">
        <div style={{ flex: '1 1 0' }}>
          <SkeletonBox w="full" h={35} r={8} />
        </div>
        <div style={{ flex: '1 1 0' }}>
          <SkeletonBox w="full" h={35} r={8} />
        </div>
      </div>
    </li>
  );
}

function GroupSkeleton({ count }: { count: number }) {
  return (
    <section className="review-group">
      <div className="review-date">
        <SkeletonBox w={80} h={17} />
      </div>
      <ul className="review-list">
        {Array.from({ length: count }, (_, i) => (
          <CardSkeleton key={i} />
        ))}
      </ul>
    </section>
  );
}

/** 내 리뷰 목록을 받는 동안 보이는 화면. 헤더·누적 바·날짜 그룹·카드가 실제와 같은 구조다. */
export function MyReviewSkeleton() {
  return (
    <>
      <MyReviewHeader />
      <div className="review-count" aria-hidden="true">
        <SkeletonBox w={92} h={16} />
        <SkeletonBox w={24} h={16} />
      </div>
      <div aria-hidden="true">
        <GroupSkeleton count={1} />
        <GroupSkeleton count={2} />
        <GroupSkeleton count={2} />
      </div>
    </>
  );
}
