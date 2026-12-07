'use client';

import { useTranslations } from 'next-intl';

import { SkeletonBox } from '@/shared/ui';

import { SubscriptionSettingsHeader } from './SubscriptionSettingsHeader';

/**
 * 구독 설정 로딩. 검색창·섹션 제목·탭은 고정 요소라 실제와 같은 클래스(`ss-*`)로 그리고,
 * 팀/선수 행의 로고·이름·구독 버튼만 박스다. 구독중 섹션은 행 하나씩, 전체 목록은 줄무늬 행이다.
 */
export function SubscriptionSettingsSkeleton() {
  const t = useTranslations('subscriptionSettings');
  return (
    <>
      <SubscriptionSettingsHeader />
      <div className="ss-search" aria-hidden="true">
        <span className="ss-search__input" style={{ display: 'flex', alignItems: 'center', color: 'var(--color-nar-text4)' }}>
          {t('searchPlaceholder')}
        </span>
        <span className="ss-search__btn">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/search.svg" alt="" width={15} height={15} />
        </span>
      </div>

      <section className="ss-section">
        <h2 className="ss-section-title">{t('subscribedTeams')}</h2>
        <Row nameW={30} />
      </section>
      <section className="ss-section">
        <h2 className="ss-section-title">{t('subscribedPlayers')}</h2>
        <Row nameW={44} />
      </section>
      <section className="ss-section ss-section--tight">
        <h2 className="ss-section-title">{t('fullList')}</h2>
        <div className="ss-tabbar">
          <div className="ss-ctabs ss-ctabs--flush">
            <span className="ss-ctab ss-ctab--on">{t('tabTeam')}</span>
            <span className="ss-ctab">{t('tabPlayer')}</span>
          </div>
        </div>
        {[30, 120, 52, 84, 60, 76, 96].map((w, i) => (
          <Row key={i} nameW={w} stripe={i % 2 === 0} />
        ))}
      </section>
    </>
  );
}

function Row({ nameW, stripe = false }: { nameW: number; stripe?: boolean }) {
  return (
    <div className={`ss-item${stripe ? ' ss-item--stripe' : ''}`} aria-hidden="true">
      <SkeletonBox w={33} h={33} r={0} />
      <span className="ss-item__name">
        <SkeletonBox w={nameW} h={16} />
      </span>
      <SkeletonBox w={74} h={34} r={10} />
    </div>
  );
}
