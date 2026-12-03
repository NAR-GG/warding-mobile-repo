import type { ReactNode } from 'react';

import { SkeletonBox } from '@/shared/ui';

/**
 * 목록 카드 스켈레톤 — Flutter `post_list_item_skeleton.dart` 의 웹 구현.
 *
 * **SSR 이라 서버가 글을 받을 때까지 화면에 아무것도 없다.** 네이티브는 탭을
 * 누르는 즉시 스켈레톤을 그리는데, 웹뷰는 그 사이 멈춘 것처럼 보인다.
 *
 * 모양은 Dart 와 같다 — 패딩 20/18, 아래 구분선, 제목 2줄(전체·160)·미리보기 2줄(전체·220)·
 * 메타(40·70). 1100ms 동안 색 알파가 0.3 ↔ 0.6 으로 선형 왕복한다(`.skeleton`).
 */
function Bar({ w, h, mt = 0 }: { w?: number; h: number; mt?: number }) {
  return (
    <div
      className="skeleton sk-post__b"
      style={{
        width: w === undefined ? undefined : `calc(${w} * var(--scale))`,
        height: `calc(${h} * var(--scale))`,
        marginTop: mt === 0 ? undefined : `calc(${mt} * var(--scale))`,
      }}
    />
  );
}

export function PostCardSkeleton() {
  return (
    <li className="sk-post">
      <Bar h={22} />
      <Bar w={160} h={22} mt={6} />
      <Bar h={21} mt={10} />
      <Bar w={220} h={21} mt={4} />
      <div className="sk-post__meta">
        <Bar w={40} h={16} />
        <Bar w={70} h={16} />
      </div>
    </li>
  );
}

/** 목록 한 화면 분량. 6개는 Dart 와 같은 수다. */
export function PostListSkeleton() {
  return (
    <main>
      <ul className="post-list">
        {Array.from({ length: 6 }, (_, i) => (
          <PostCardSkeleton key={i} />
        ))}
      </ul>
    </main>
  );
}

/** 한 줄 높이(시안 px)를 지키면서 안에 막대를 세로 가운데로 둔다. */
function Line({ lh, children }: { lh: number; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', height: `calc(${lh} * var(--scale))` }}>
      {children}
    </div>
  );
}

/**
 * 실제 `PostCard`(`post-item`)와 같은 뼈대의 스켈레톤 — 제목 16/1.4, 미리보기 14/1.5 2줄,
 * 메타 12.5/1.45, 우측 썸네일 62. 클래스를 그대로 써서 패딩·구분선·간격이 같다.
 * (`PostCardSkeleton` 은 Dart 스켈레톤 모양이라 그대로 둔다.)
 */
export function PostItemSkeleton({ titleWidth = 210 }: { titleWidth?: number }) {
  return (
    <li className="post-item" aria-hidden="true">
      <div className="post-item__link">
        <div className="post-item__main">
          <Line lh={22.4}>
            <SkeletonBox w={titleWidth} h={17} />
          </Line>
          <div style={{ marginTop: 'calc(4 * var(--scale))' }}>
            <Line lh={21}>
              <SkeletonBox w="full" h={14} />
            </Line>
            <Line lh={21}>
              <SkeletonBox w={150} h={14} />
            </Line>
          </div>
          <div className="post-item__meta">
            <Line lh={18.1}>
              <SkeletonBox w={58} h={12} />
            </Line>
            <Line lh={18.1}>
              <SkeletonBox w={72} h={12} />
            </Line>
          </div>
        </div>
        <div style={{ flex: 'none', marginLeft: 'calc(12 * var(--scale))' }}>
          <SkeletonBox w={62} h={62} r={6} />
        </div>
      </div>
    </li>
  );
}
