'use client';

import { useTranslations } from 'next-intl';
import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';
import { SkeletonBox } from '@/shared/ui';

/**
 * 글쓰기 라우트 로딩(수정 모드는 기존 글을 받는 동안). 실제 `WriteForm` 과 같은 뼈대 —
 * 헤더는 실제 것(우측 임시·등록 문구 포함), 제목 칸은 `write__title`, 본문은 줄 박스,
 * 아래 툴바는 `write__tools`(사진·링크·투표 3칸)다.
 */
export function WriteSkeleton() {
  const t = useTranslations('communityWrite');
  return (
    <main>
      <div className="write">
        <DetailHeader
          title={t('headerTitle')}
          onBack={goBack}
          trailing={
            <>
              <span className="write__header-btn">{t('draft')}</span>
              <span className="write__header-btn" style={{ color: 'var(--color-nar-dark300)' }}>{t('submit')}</span>
            </>
          }
        />

        <div className="write__title" aria-hidden="true">
          <div style={{ display: 'flex', alignItems: 'center', height: 'calc(24.8 * var(--scale))' }}>
            <SkeletonBox w={150} h={18} />
          </div>
        </div>

        <div className="write__body" aria-hidden="true" style={{ width: 'auto' }}>
          {['full', 'full', 'full', 220].map((w, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', height: 'calc(23.2 * var(--scale))' }}>
              <SkeletonBox w={w as number | 'full'} h={15} />
            </div>
          ))}
        </div>

        <div className="write__tools" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ flex: '1 1 0' }}>
              <SkeletonBox w="full" h={38} r={9} />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
