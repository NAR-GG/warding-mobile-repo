'use client';

import { useTranslations } from 'next-intl';
import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';
import { SkeletonBox } from '@/shared/ui';

/** 줄 높이(lh)만큼 자리를 잡고 박스는 세로 가운데에 둔다. */
function Line({ w, h, lh }: { w: number; h: number; lh: number }) {
  return (
    <div style={{ height: `calc(${lh} * var(--scale))`, display: 'flex', alignItems: 'center' }}>
      <SkeletonBox w={w} h={h} />
    </div>
  );
}

function ReviewTileSkeleton() {
  return (
    <li className="comment-tile">
      <div className="review-card__author">
        <SkeletonBox w={32} h={32} r={16} />
        <SkeletonBox w={110} h={14} />
        <SkeletonBox w={21} h={21} r={10.5} />
        <span style={{ marginLeft: 'auto', display: 'flex' }}>
          <SkeletonBox w={64} h={11} />
        </span>
      </div>
      <SkeletonBox w={87} h={16} />
    </li>
  );
}

/**
 * 선수 평점을 받는 동안 보이는 화면. 헤더(세트 드롭다운 자리 포함)·챔피언 카드·평점 분포·
 * 평점 남기기 버튼·코멘트 목록이 실제와 같은 클래스(`champ-card`·`rating-dist`·`comment-*`)다.
 */
export function PlayerRatingSkeleton() {
  const t = useTranslations('playerRating');
  return (
    <>
      <DetailHeader
        title={t('title')}
        onBack={goBack}
        trailing={
          <span className="pr-set" aria-hidden="true">
            <SkeletonBox w={36} h={14} />
            <img className="pr-set__chev" src="/icons/chevron-down.svg" alt="" />
          </span>
        }
      />

      <div aria-hidden="true">
        {/* 챔피언 카드: 사진 62 · 이름/포지션 · KDA */}
        <section className="champ-card">
          <div className="champ-card__content">
            <div className="champ-card__left">
              <SkeletonBox w={62} h={62} r={8} />
              <div className="champ-card__text">
                <Line w={90} h={18} lh={26.1} />
                <Line w={60} h={16} lh={23.2} />
              </div>
            </div>
            <div className="champ-card__kda">
              <Line w={28} h={14} lh={20.3} />
              <Line w={60} h={16} lh={23.2} />
            </div>
          </div>
        </section>

        {/* 평균·별·참여 수 + 5줄 분포 */}
        <section className="rating-dist">
          <div className="rating-dist__summary">
            <Line w={46} h={28} lh={46.4} />
            <SkeletonBox w={115} h={20} />
            <Line w={70} h={14} lh={19.6} />
          </div>
          <ul className="rating-dist__rows">
            {[0, 1, 2, 3, 4].map((i) => (
              <li key={i} className="rating-dist__row">
                <SkeletonBox w={8} h={11} />
                <span className="rating-dist__track" />
                <SkeletonBox w={26} h={11} />
              </li>
            ))}
          </ul>
        </section>

        <div className="rating-sheet__actions">
          <SkeletonBox w="full" h={34} r={10} />
        </div>

        <section className="comment-section">
          <header className="comment-section__head">
            <SkeletonBox w={72} h={16} />
            <SkeletonBox w={44} h={16} />
          </header>
          <ul>
            {[0, 1, 2, 3].map((i) => (
              <ReviewTileSkeleton key={i} />
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
