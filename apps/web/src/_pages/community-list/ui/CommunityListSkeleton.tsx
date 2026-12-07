import { useTranslations } from 'next-intl';

import { SkeletonBox } from '@/shared/ui';
import { PostItemSkeleton } from '@/widgets/post-card';

/**
 * 커뮤니티 목록 로딩 — 실제 화면과 같은 헤더(`board-header`)·목록(`post-list`)·글쓰기 FAB 자리.
 * 제목은 정적 문구라 그대로 그리고, 데이터가 필요한 것(검색·벨·글·FAB)만 박스로 둔다.
 */
export function CommunityListSkeleton() {
  const t = useTranslations('community');
  return (
    <main>
      <header className="board-header">
        <h1 className="board-header__title">{t('title')}</h1>
        <div className="board-header__actions" aria-hidden="true">
          <SkeletonBox w={40} h={40} r={20} />
          <SkeletonBox w={40} h={40} r={20} />
        </div>
      </header>

      <ul className="post-list">
        {[210, 160, 230, 190, 200, 170].map((w, i) => (
          <PostItemSkeleton key={i} titleWidth={w} />
        ))}
      </ul>

      <span
        aria-hidden="true"
        className="write-fab skeleton"
        style={{
          width: 'calc(96 * var(--scale))',
          padding: 0,
          background: 'var(--color-nar-line2)',
        }}
      />
    </main>
  );
}
