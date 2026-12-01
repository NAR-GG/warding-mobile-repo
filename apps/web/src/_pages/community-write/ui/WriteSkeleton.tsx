'use client';

import { useTranslations } from 'next-intl';
import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';
import { SkeletonBox } from '@/shared/ui';

/** 글쓰기 라우트 로딩(수정 모드는 기존 글을 받는 동안). 헤더는 실제 것, 본문은 제목·줄 모양이다. */
export function WriteSkeleton() {
  const t = useTranslations('communityWrite');
  return (
    <main>
      <div className="write">
        <DetailHeader title={t('headerTitle')} onBack={goBack} />
        <div aria-hidden="true" style={{ paddingTop: 'calc(16 * var(--scale))' }}>
          <SkeletonBox w="full" h={28} />
          <div style={{ height: 'calc(24 * var(--scale))' }} />
          {[100, 100, 100, 70].map((w, i) => (
            <div key={i} style={{ marginBottom: 'calc(12 * var(--scale))' }}>
              <SkeletonBox w={w === 100 ? 'full' : 240} h={14} />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
