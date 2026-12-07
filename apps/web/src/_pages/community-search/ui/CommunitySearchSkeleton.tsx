'use client';

import { useTranslations } from 'next-intl';

import { goBack } from '@/shared/bridge';

/**
 * 검색 로딩 — 실제 `SearchBody` 의 검색 바(`search-bar`)를 그대로 그린다. 첫 화면은 입력 전
 * 안내 문구뿐이라 바 아래는 비워 둔다(목록 박스를 깔면 입력 전 화면과 어긋난다).
 */
export function CommunitySearchSkeleton() {
  const t = useTranslations('community');
  return (
    <main>
      <div className="search-bar">
        <button type="button" className="search-bar__back" onClick={goBack} aria-label={t('back')}>
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M15 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="search-bar__field">
          <svg className="search-bar__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
            <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            className="search-bar__input"
            type="search"
            readOnly
            placeholder={t('search.placeholder')}
          />
        </div>
      </div>
    </main>
  );
}
