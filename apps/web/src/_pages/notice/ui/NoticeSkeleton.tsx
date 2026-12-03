import { useTranslations } from 'next-intl';

import { SkeletonBox } from '@/shared/ui';

import { NoticeHeader } from './NoticeHeader';

/** 실제 줄 높이(`rowH`)만큼 자리를 잡고 막대를 가운데에 둔다. */
function Row({ rowH, barH, w, mt = 0 }: { rowH: number; barH: number; w: number | 'full'; mt?: number }) {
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

/** 본문 14px × 1.6 줄 높이. */
const P = 22.4;

function Para({ widths }: { widths: Array<number | 'full'> }) {
  return (
    <>
      {widths.map((w, i) => (
        <Row key={i} rowH={P} barH={12} w={w} />
      ))}
    </>
  );
}

function Spacer() {
  return <div style={{ height: 'calc(10 * var(--scale))' }} />;
}

/**
 * 공지 상세를 받는 동안 보이는 화면.
 *
 * **목록 스켈레톤과 따로 둔다.** `app/notice/loading.tsx` 는 하위 경로인
 * `[id]` 에도 적용되므로, 상세에 자체 `loading.tsx` 가 없으면 상세를 여는
 * 동안 목록 카드 6장이 깜빡인다.
 *
 * 실제 `.notice` 컨테이너를 쓰고 제목(19px×1.35, 2줄)·날짜·본문(14px×1.6) 줄 높이대로
 * 자리를 잡는다.
 */
export function NoticeSkeleton() {
  const t = useTranslations('notice');
  return (
    <>
      <NoticeHeader title={t('title')} />

      <article className="notice" aria-hidden="true">
        <Row rowH={25.65} barH={19} w={300} />
        <Row rowH={25.65} barH={19} w={190} />
        <Row rowH={14.5} barH={11} w={70} mt={6} />

        <div className="notice__body">
          <Para widths={[190]} />
          <Spacer />
          <Para widths={['full', 'full', 'full', 140]} />
          <Spacer />
          <Row rowH={22.5} barH={15} w={110} />
          <Para widths={['full', 230]} />
          <Spacer />
          <Row rowH={22.5} barH={15} w={90} />
          <Para widths={['full', 'full', 100]} />
          <Spacer />
          <Row rowH={22.5} barH={15} w={100} />
          <Para widths={['full', 'full']} />
        </div>
      </article>
    </>
  );
}
