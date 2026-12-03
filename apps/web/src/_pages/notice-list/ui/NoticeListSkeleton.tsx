import { SkeletonBox } from '@/shared/ui';

import { NoticeListHeader } from './NoticeListHeader';

/** 줄 박스 — 실제 텍스트의 line-height(`rowH`)만큼 자리를 잡고 막대는 그 안에서 가운데에 둔다. */
function Row({ rowH, barH, w, mt = 0 }: { rowH: number; barH: number; w: number; mt?: number }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        height: `calc(${rowH} * var(--scale))`,
        marginTop: mt === 0 ? undefined : `calc(${mt} * var(--scale))`,
      }}
    >
      <SkeletonBox w={w} h={barH} />
    </div>
  );
}

// 제목 줄 높이는 14.5 × 1.4 = 20.3, 날짜 줄은 12px 글자의 기본 줄 높이(약 13.3).
const TITLE_ROW = 20.3;
const DATE_ROW = 14;
const PIN_ROW = 13;

/** [고정 여부, 제목 줄 수, 마지막 줄 폭]. 첫 화면 실제 모양(고정 1 + 한 줄 카드)에 맞춘다. */
const CARDS: ReadonlyArray<readonly [boolean, 1 | 2, number]> = [
  [true, 2, 150],
  [false, 1, 200],
  [false, 1, 250],
  [false, 1, 180],
  [false, 1, 240],
  [false, 1, 210],
  [false, 1, 170],
  [false, 1, 220],
];

/**
 * 목록을 받는 동안 즉시 보이는 화면.
 *
 * 카드 테두리·패딩은 실제 `.notice-card*` 클래스를 그대로 쓰고, 안쪽은 실제 줄 높이
 * (고정 라벨 11px·제목 14.5×1.4·날짜 12px)만큼 자리를 잡는다 — 다르면 데이터가 들어오는
 * 순간 레이아웃이 튄다.
 *
 * **헤더를 포함한다.** 헤더까지 비어 있으면 화면이 통째로 바뀐 것처럼 보이고, 뒤로가기도
 * 이 동안 눌릴 수 있어야 한다.
 */
export function NoticeListSkeleton() {
  return (
    <main>
      <NoticeListHeader />

      <ul className="notice-list" aria-hidden="true">
        {CARDS.map(([pinned, lines, lastW], i) => (
          <li
            className={pinned ? 'notice-card notice-card--pinned' : 'notice-card'}
            key={i}
          >
            <div className="notice-card__inner">
              {pinned ? <Row rowH={PIN_ROW} barH={10} w={36} /> : null}
              {pinned ? <div style={{ height: 'calc(6 * var(--scale))' }} /> : null}
              {lines === 2 ? <Row rowH={TITLE_ROW} barH={14} w={300} /> : null}
              <Row rowH={TITLE_ROW} barH={14} w={lastW} />
              <Row rowH={DATE_ROW} barH={10} w={66} mt={6} />
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
