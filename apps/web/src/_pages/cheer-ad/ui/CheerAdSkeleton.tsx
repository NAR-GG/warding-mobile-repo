import { SkeletonBox } from '@/shared/ui';

import { CheerAdHeader } from './CheerAdHeader';

/** 응원 광고 안내 라우트 로딩. 상품 3종 카드 모양을 맞춘다. */
export function CheerAdSkeleton() {
  return (
    <>
      <CheerAdHeader />
      <div className="cheer-ad" aria-hidden="true">
        <SkeletonBox w={220} h={24} />
        <div style={{ height: 'calc(8 * var(--scale))' }} />
        <SkeletonBox w={160} h={14} />
        <ul className="cheer-ad__slots">
          {[0, 1, 2].map((i) => (
            <li key={i} className="cheer-ad__slot">
              <div className="cheer-ad__thumb skeleton sk-thumb" />
              <div style={{ height: 'calc(10 * var(--scale))' }} />
              <SkeletonBox w={80} h={14} />
              <div style={{ height: 'calc(6 * var(--scale))' }} />
              <SkeletonBox w={60} h={12} />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
