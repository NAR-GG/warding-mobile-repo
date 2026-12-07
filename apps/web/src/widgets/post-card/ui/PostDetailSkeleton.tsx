'use client';
import type { ReactNode } from 'react';

import { useTranslations } from 'next-intl';
import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';
import { SkeletonBox } from '@/shared/ui';

/**
 * 글 상세 스켈레톤 — 실제 `CommunityPostPage` 와 같은 뼈대다.
 *
 * 헤더는 실제 `DetailHeader`(뒤로가기가 눌린다)이고 우측 벨·더보기 자리만 박스다.
 * 본문(`post`)·반응 줄(`post-actions`)·댓글(`comment`)·하단 입력 바(`comment-input`)는
 * 같은 클래스를 써서 패딩·구분선·간격이 같다. 텍스트·이미지 자리에만 박스를 넣는다.
 */

/** 줄 높이(시안 px)를 지키고 막대는 세로 가운데에 둔다. */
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

function CommentRow({ w }: { w: number }) {
  return (
    <div className="comment" aria-hidden="true">
      <SkeletonBox w={28} h={28} r={14} />
      <div className="comment__main">
        <Line lh={17.4}>
          <SkeletonBox w={w} h={12} />
        </Line>
        <Line lh={19.5} mt={3}>
          <SkeletonBox w="full" h={13} />
        </Line>
        <Line lh={16} mt={6}>
          <SkeletonBox w={56} h={11} />
        </Line>
      </div>
    </div>
  );
}

export function PostDetailSkeleton() {
  const t = useTranslations('community.post');
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh' }}>
      <DetailHeader
        title={t('boardAll')}
        onBack={goBack}
        trailing={
          <>
            <span className="post-head__icon">
              <SkeletonBox w={20} h={20} r={10} />
            </span>
            <span className="post-head__icon post-head__icon--more">
              <SkeletonBox w={18} h={18} r={9} />
            </span>
          </>
        }
      />

      <article className="post" aria-hidden="true">
        <div className="post__meta">
          <SkeletonBox w={34} h={34} r={17} />
          <div className="post__who">
            <Line lh={18.85}>
              <SkeletonBox w={90} h={13} />
            </Line>
            <Line lh={16}>
              <SkeletonBox w={64} h={11} />
            </Line>
          </div>
        </div>

        <Line lh={25.2} mt={14}>
          <SkeletonBox w={230} h={19} />
        </Line>

        <div className="post__body">
          {[0, 1, 2].map((i) => (
            <div key={i}>
              <Line lh={23.1}>
                <SkeletonBox w="full" h={14} />
              </Line>
              <Line lh={23.1}>
                <SkeletonBox w={i === 2 ? 120 : 'full'} h={14} />
              </Line>
            </div>
          ))}
        </div>
      </article>

      <div className="post-actions" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="post-actions__cell">
            <SkeletonBox w={56} h={14} />
          </div>
        ))}
      </div>

      <section className="comments-section" aria-hidden="true">
        <div className="comments-head">
          <Line lh={18.85}>
            <SkeletonBox w={48} h={13} />
          </Line>
        </div>
        <CommentRow w={72} />
        <CommentRow w={60} />
        <CommentRow w={84} />
      </section>

      <div style={{ flex: 1 }} />

      <div className="comment-input" aria-hidden="true">
        <div className="comment-input__row">
          <div style={{ flex: 1, minWidth: 0 }}>
            <SkeletonBox w="full" h={40} r={20} />
          </div>
          <div className="comment-input__submit">
            <SkeletonBox w={26} h={14} />
          </div>
        </div>
      </div>
    </div>
  );
}
