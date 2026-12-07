import { SkeletonBox } from './SkeletonBox';

/** 기기 설정을 읽는 동안(브리지 `getPref`) 설정 카드 자리를 채운다. 설정 화면 둘이 쓴다. */
export function PrefCardSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <section className="account-card pref-section" aria-hidden="true">
      <div className="pref-card">
        <SkeletonBox w={120} h={16} />
        <div style={{ height: 'calc(10 * var(--scale))' }} />
        <SkeletonBox w="full" h={13} />
        <div style={{ height: 'calc(16 * var(--scale))' }} />
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} style={{ marginTop: i === 0 ? 0 : 'calc(12 * var(--scale))' }}>
            <SkeletonBox w="full" h={40} r={10} />
          </div>
        ))}
      </div>
    </section>
  );
}
