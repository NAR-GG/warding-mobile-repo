import { SkeletonBox, SkeletonLine } from '@/shared/ui';

import { AdGuideHeader } from './AdGuideHeader';

/** 랜딩 본문 13px × 1.6 줄 높이. */
const P = 20.8;

function Spacer() {
  return <div style={{ height: 'calc(10 * var(--scale))' }} />;
}

/**
 * 광고 안내를 받는 동안 보이는 화면.
 *
 * 실제 `.notice--landing` 컨테이너(위 8·제목 20×1.35·본문 13×1.6)와 하단 고정 버튼
 * 자리(`.bottom-action`)까지 그려, 데이터가 들어와도 버튼이 늦게 튀어나오지 않는다.
 */
export function AdGuideSkeleton() {
  return (
    <>
      <AdGuideHeader />

      <article className="notice notice--landing" aria-hidden="true">
        <SkeletonLine lh={27} h={20} w={210} />

        <div className="notice__body">
          <SkeletonLine lh={P} h={11} w="full" />
          <SkeletonLine lh={P} h={11} w={60} />
          <Spacer />
          <SkeletonLine lh={22.5} h={15} w={80} mt={20} />
          <Spacer />
          <SkeletonLine lh={P} h={11} w="full" mt={4} />
          <SkeletonLine lh={P} h={11} w="full" />
          <SkeletonLine lh={P} h={11} w={170} />
          <SkeletonLine lh={P} h={11} w="full" />
          <Spacer />
          <SkeletonLine lh={P} h={11} w="full" />
          <SkeletonLine lh={P} h={11} w={50} />
          {/* 실제는 가로로 넘기는 이미지 스트립이라 두 번째 카드가 오른쪽에서 잘려 보인다. */}
          <div
            style={{
              display: 'flex',
              gap: 'calc(11 * var(--scale))',
              marginTop: 'calc(10 * var(--scale))',
              overflow: 'hidden',
            }}
          >
            <SkeletonBox w={274} h={274} r={16} />
            <SkeletonBox w={274} h={270} r={16} />
          </div>
          <SkeletonLine lh={16} h={11} w={56} mt={10} />
          <SkeletonLine lh={22.5} h={15} w={110} mt={28} />
        </div>
      </article>

      <div className="bottom-action">
        <SkeletonBox w="full" h={50} r={25} />
      </div>
    </>
  );
}
