'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';

import type { ChampionSort } from '../lib/format';

const PREVIEW = 5;

/**
 * 솔랭 vs 월즈 챔피언 표 — 정렬 칩과 '전체 보기' 만 클라이언트 상태다.
 *
 * 두 정렬 순서의 행을 **서버가 모두 그려서** 넘긴다. 클라이언트가 정렬하면
 * "마지막 플레이" 같은 상대 시각 문구를 다시 계산해야 하고, 서버와 브라우저의
 * 시계가 달라 하이드레이션이 어긋난다.
 */
export function ChampionSection({
  bySolo,
  byWorlds,
  labels,
}: {
  bySolo: ReactNode[];
  byWorlds: ReactNode[];
  labels: {
    sortSolo: string;
    sortWorlds: string;
    header: ReactNode;
    seeAll: string;
  };
}) {
  const [sort, setSort] = useState<ChampionSort>('solo');
  const [open, setOpen] = useState(false);
  const rows = sort === 'solo' ? bySolo : byWorlds;
  const shown = open ? rows : rows.slice(0, PREVIEW);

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
      <div className="pl-card pl-champs">
        {labels.header}
        {shown}
      </div>
      {!open && rows.length > PREVIEW ? (
        <button type="button" className="pl-more" onClick={() => setOpen(true)}>
          {labels.seeAll}
          <span aria-hidden="true">⌄</span>
        </button>
      ) : null}
    </>
  );
}
