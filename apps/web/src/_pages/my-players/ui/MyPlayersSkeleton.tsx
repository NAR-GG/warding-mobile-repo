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

function Row() {
  return (
    <li className="mp-row">
      <div className="mp-row__main">
        <SkeletonBox w={40} h={40} r={20} />
        <span className="mp-row__text">
          <Line w={110} h={16} lh={26.4} />
          <Line w={130} h={14} lh={21} />
        </span>
      </div>
    </li>
  );
}

function Group({ labelW, rows }: { labelW: number; rows: number }) {
  return (
    <section>
      <h2 className="mp-group">
        <Line w={labelW} h={13} lh={17.5} />
      </h2>
      <ul className="mp-list">
        {Array.from({ length: rows }, (_, i) => (
          <Row key={i} />
        ))}
      </ul>
    </section>
  );
}

/**
 * 내 선수 로딩 화면 — 헤더·검색창·팀 칩·묶음(제목 + 카드 안 줄)이 실제와 같은 클래스(`mp-*`)다.
 * 헤더는 실제 그대로 그려 뒤로가기가 눌린다.
 */
export function MyPlayersSkeleton() {
  const t = useTranslations('myPlayers');
  return (
    <div aria-busy="true" aria-label={t('loading')}>
      <DetailHeader title={t('title')} align="start" onBack={goBack} />

      <div className="mp-search" aria-hidden="true">
        <SkeletonBox w={16} h={16} r={8} />
        <div style={{ flex: '1 1 auto', padding: 'calc(10 * var(--scale)) 0' }}>
          <Line w={70} h={14} lh={19.6} />
        </div>
      </div>

      <div className="mp-chips" aria-hidden="true">
        <SkeletonBox w={52} h={34} r={17} />
        <SkeletonBox w={56} h={34} r={17} />
        <SkeletonBox w={56} h={34} r={17} />
        <SkeletonBox w={56} h={34} r={17} />
      </div>

      <div aria-hidden="true">
        <Group labelW={96} rows={2} />
        <Group labelW={96} rows={3} />
        <Group labelW={96} rows={4} />
      </div>
    </div>
  );
}
