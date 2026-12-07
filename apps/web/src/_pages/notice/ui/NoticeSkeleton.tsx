import { useTranslations } from 'next-intl';

import { SkeletonLine } from '@/shared/ui';

import { NoticeHeader } from './NoticeHeader';

/** 본문 14px × 1.6 줄 높이. */
const P = 22.4;

function Para({ widths }: { widths: Array<number | 'full'> }) {
  return (
    <>
      {widths.map((w, i) => (
        <SkeletonLine key={i} lh={P} h={12} w={w} />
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
        <SkeletonLine lh={25.65} h={19} w={300} />
        <SkeletonLine lh={25.65} h={19} w={190} />
        <SkeletonLine lh={14.5} h={11} w={70} mt={6} />

        <div className="notice__body">
          <Para widths={[190]} />
          <Spacer />
          <Para widths={['full', 'full', 'full', 140]} />
          <Spacer />
          <SkeletonLine lh={22.5} h={15} w={110} />
          <Para widths={['full', 230]} />
          <Spacer />
          <SkeletonLine lh={22.5} h={15} w={90} />
          <Para widths={['full', 'full', 100]} />
          <Spacer />
          <SkeletonLine lh={22.5} h={15} w={100} />
          <Para widths={['full', 'full']} />
        </div>
      </article>
    </>
  );
}
