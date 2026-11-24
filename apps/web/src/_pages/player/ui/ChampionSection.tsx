'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';

import type { ChampionSort } from '../lib/format';

import { MoreChevron } from './MoreChevron';

/** 처음에 보이는 행 수. CSS(`.pl-champs:not(.pl-champs--open)`)의 `nth-child(n+6)` 과 같다. */
export const CHAMPION_PREVIEW = 5;

/**
 * 솔랭 vs 월즈 챔피언 표 — 정렬 칩과 '전체 보기' 만 클라이언트 상태다.
 *
 * 두 정렬 순서의 목록을 **서버가 각각 완성해서** 넘긴다. 클라이언트가 정렬하면
 * "마지막 플레이" 같은 상대 시각 문구를 다시 계산해야 하고, 서버와 브라우저의
 * 시계가 달라 하이드레이션이 어긋난다.
 *
 * **행 배열을 props 로 받지 않는다.** 서버가 만든 요소 배열을 클라이언트가 잘라 그리면
 * 개발 모드가 key 경고를 낸다(요소에는 key 가 있는데도 props 로 건너온 배열은 검증
 * 표시가 사라진다). 서버가 행들을 `div` 하나로 감싸 넘기고(배열이 경계를 넘지 않는다),
 * 처음 5행만 보이게 하는 일은 CSS 가 한다.
 */
export function ChampionSection({
  solo,
  worlds,
  total,
  labels,
}: {
  /** 솔랭순 행 목록 — 서버가 `.pl-champ-list` 로 감싸 그린다. */
  solo: ReactNode;
  /** 월즈순 행 목록 — 위와 같다. */
  worlds: ReactNode;
  total: number;
  labels: {
    sortSolo: string;
    sortWorlds: string;
    header: ReactNode;
    seeAll: string;
  };
}) {
  const [sort, setSort] = useState<ChampionSort>('solo');
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="pl-chips" role="radiogroup">
        {(['solo', 'worlds'] as const).map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={sort === s}
            className={`pl-chip${sort === s ? ' pl-chip--on' : ''}`}
            onClick={() => setSort(s)}
          >
            {s === 'solo' ? labels.sortSolo : labels.sortWorlds}
          </button>
        ))}
      </div>
      <div className={`pl-card pl-champs${open ? ' pl-champs--open' : ''}`}>
        {labels.header}
        <div hidden={sort !== 'solo'}>{solo}</div>
        <div hidden={sort !== 'worlds'}>{worlds}</div>
      </div>
      {!open && total > CHAMPION_PREVIEW ? (
        <button type="button" className="pl-more pl-more--solo" onClick={() => setOpen(true)}>
          {labels.seeAll}
          <MoreChevron />
        </button>
      ) : null}
    </>
  );
}
