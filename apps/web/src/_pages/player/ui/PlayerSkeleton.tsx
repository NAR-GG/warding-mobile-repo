import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';

import { PlayerHeader } from './PlayerHeader';

/** Dart `NarSkeletonBox(width·scale, height·scale, radius)` — 값은 375 기준이다. */
function Box({ w, h, r = 4 }: { w: number; h: number; r?: number }) {
  const style: CSSProperties = {
    width: `calc(${w} * var(--scale))`,
    height: `calc(${h} * var(--scale))`,
    borderRadius: `calc(${r} * var(--scale))`,
  };
  return <span className="pl-sk__box" style={style} />;
}

/**
 * 선수 페이지 첫 로딩 틀(Dart `PlayerSkeleton`). 실제 화면과 같은 순서로 둔다 —
 * 큰 카드 → 지표 3칸 → 탭 → 섹션 제목 + 카드. 헤더는 제목·벨 없이 뒤로가기만 있다
 * (Dart 도 `detail == null` 이면 제목 `''`, 벨 없음).
 */
export function PlayerSkeleton() {
  const t = useTranslations('player');
  return (
    <>
      <PlayerHeader title="" />
      <div className="pl-body pl-sk" aria-busy="true" aria-label={t('loading')}>
        <div className="pl-card pl-sk__hero">
          <div className="pl-sk__row">
            <Box w={20} h={20} r={10} />
            <Box w={90} h={13} />
          </div>
          <div className="pl-sk__spacer" />
          <Box w={70} h={12} />
          <div className="pl-sk__row pl-sk__row--last">
            <Box w={20} h={20} r={6} />
            <Box w={160} h={14} />
          </div>
        </div>

        <div className="pl-stats">
          {[0, 1, 2].map((i) => (
            <div key={i} className="pl-stat">
              <span className="pl-stat__label">{' '}</span>
              <span className="pl-sk__value">
                <Box w={40} h={17} />
              </span>
            </div>
          ))}
        </div>

        <div className="pl-sk__tabs">
          <Box w={60} h={20} />
          <Box w={60} h={20} />
        </div>

        <div className="pl-sk__title">
          <Box w={120} h={17} />
        </div>
        <div className="pl-card pl-sk__list">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="pl-sk__item">
              <Box w={34} h={34} r={6} />
              <span className="pl-sk__lines">
                <Box w={140} h={13} />
                <Box w={90} h={12} />
              </span>
              <Box w={36} h={24} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
