import { SkeletonBox } from '@/shared/ui';

import { MatchDetailHeader } from './MatchDetailHeader';

/**
 * 경기 상세를 받는 동안 보이는 화면. 실제 화면과 **같은 클래스·치수**로 쌓는다 —
 * 스코어 영역(리그·날짜, 양 팀 로고 박스, 점수) → 버튼 줄 → 탭 3개 → 본문 순서다.
 * 박스 하나로 때우면 데이터가 들어올 때 화면 전체가 튄다.
 */
export function MatchDetailSkeleton() {
  return (
    <>
      <MatchDetailHeader bell={<SkeletonBox w={86} h={36} r={18} />} />
      <div aria-busy="true">
        <section className="md-score" aria-hidden="true">
          <div className="md-score__meta">
            <SkeletonBox w={120} h={14} />
            <span className="md-score__fill" />
            <SkeletonBox w={52} h={24} r={8} />
          </div>
          <div className="md-score__row">
            <SkeletonTeam />
            <div className="md-score__mid">
              <SkeletonBox w={72} h={36} />
            </div>
            <SkeletonTeam />
          </div>
        </section>

        <div className="md-actionrow" aria-hidden="true">
          <SkeletonBox w="full" h={34} r={8} />
        </div>

        <div className="md-tabs" aria-hidden="true" style={{ alignItems: 'center', gap: 'calc(12 * var(--scale))' }}>
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
              <SkeletonBox w={40} h={16} />
            </span>
          ))}
        </div>

        <div aria-hidden="true" style={{ padding: 'calc(16 * var(--scale)) calc(12 * var(--scale)) 0' }}>
          <SkeletonBox w={110} h={18} />
          <div style={{ display: 'flex', gap: 'calc(4 * var(--scale))', marginTop: 'calc(44 * var(--scale))' }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <SkeletonBox key={i} w={38} h={38} r={8} />
            ))}
          </div>
          <div style={{ display: 'flex', gap: 'calc(2 * var(--scale))', marginTop: 'calc(8 * var(--scale))' }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <SkeletonBox key={i} w={64} h={107} r={8} />
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'calc(12 * var(--scale))' }}>
            <SkeletonBox w={62} h={24} r={8} />
            <SkeletonBox w={80} h={26} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', margin: 'calc(10 * var(--scale)) 0' }}>
            <SkeletonBox w={56} h={34} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <SkeletonBox w={200} h={26} />
            <SkeletonBox w={62} h={24} r={8} />
          </div>
        </div>
      </div>
    </>
  );
}

/** 팀 한 칸 — 진영 배지(59x24)·로고 박스(80x80)·팀명. */
function SkeletonTeam() {
  return (
    <span className="md-team">
      <SkeletonBox w={59} h={24} r={8} />
      <span style={{ marginTop: 'calc(8 * var(--scale))', display: 'block' }}>
        <SkeletonBox w={80} h={80} r={10} />
      </span>
      <span
        style={{
          marginTop: 'calc(8 * var(--scale))',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 'calc(6 * var(--scale))',
          width: 'calc(80 * var(--scale))',
          height: 'calc(38 * var(--scale))',
        }}
      >
        <SkeletonBox w={64} h={14} />
        <SkeletonBox w={44} h={14} />
      </span>
    </span>
  );
}
