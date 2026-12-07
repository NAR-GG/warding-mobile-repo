import { SkeletonBox, SkeletonLine } from '@/shared/ui';

/**
 * 실제 `PostCard`(`post-item`)와 같은 뼈대의 스켈레톤 — 제목 16/1.4, 미리보기 14/1.5 2줄,
 * 메타 12.5/1.45, 우측 썸네일 62. 클래스를 그대로 써서 패딩·구분선·간격이 같다.
 */
export function PostItemSkeleton({ titleWidth = 210 }: { titleWidth?: number }) {
  return (
    <li className="post-item" aria-hidden="true">
      <div className="post-item__link">
        <div className="post-item__main">
          <SkeletonLine lh={22.4} w={titleWidth} h={17} />
          <div style={{ marginTop: 'calc(4 * var(--scale))' }}>
            <SkeletonLine lh={21} w="full" h={14} />
            <SkeletonLine lh={21} w={150} h={14} />
          </div>
          <div className="post-item__meta">
            <SkeletonLine lh={18.1} w={58} h={12} />
            <SkeletonLine lh={18.1} w={72} h={12} />
          </div>
        </div>
        <div style={{ flex: 'none', marginLeft: 'calc(12 * var(--scale))' }}>
          <SkeletonBox w={62} h={62} r={6} />
        </div>
      </div>
    </li>
  );
}
