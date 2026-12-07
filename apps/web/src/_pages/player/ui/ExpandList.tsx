'use client';

import { Fragment, useState } from 'react';
import type { ReactNode } from 'react';
import { Card } from 'warding-ui';

import { MoreChevron } from './MoreChevron';

/**
 * 처음엔 앞 [preview] 개만 보이고 '더 보기' 로 전부 펴는 목록.
 *
 * **행은 서버가 그려서 넘긴다** — 이 컴포넌트는 펼침 상태만 갖는다(클라이언트
 * 경계를 최소로 두려는 것이다). 한 번 펴면 다시 접지 않는다(Dart `expand*`).
 */
export function ExpandList({
  items,
  preview,
  moreLabel,
  inCard = false,
  cardItems = false,
}: {
  items: ReactNode[];
  preview: number;
  /** 예: `7판 더 보기`. 서버가 개수를 넣어 만든다. */
  moreLabel: string;
  /** 카드 안 하단에 붙는 모양인가. */
  inCard?: boolean;
  /** 행들을 카드로 감싸고 '더 보기' 는 카드 밖 독립 버튼으로 둔다(Dart `NarCard` + `NarMoreButton`). */
  cardItems?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const shown = open ? items : items.slice(0, preview);
  const canExpand = !open && items.length > preview;
  const rows = shown.map((row, i) => <Fragment key={i}>{row}</Fragment>);
  const more = canExpand ? (
    <button
      type="button"
      className={`pl-more${inCard ? ' pl-more--card' : ''}${cardItems ? ' pl-more--solo' : ''}`}
      onClick={() => setOpen(true)}
    >
      {moreLabel}
      <MoreChevron />
    </button>
  ) : null;
  return cardItems ? (
    <>
      <Card>{rows}</Card>
      {more}
    </>
  ) : (
    <>
      {rows}
      {more}
    </>
  );
}
