import { SkeletonBox } from '@/shared/ui';

import { MySubscriptionSettingHeader } from './MySubscriptionSettingHeader';

/** 마이 구독 설정 로딩 — 관리 카드와 알림 세부 설정 블록. */
export function MySubscriptionSettingSkeleton() {
  return (
    <>
      <MySubscriptionSettingHeader />
      <div aria-hidden="true">
        <section className="ss-manage">
          <SkeletonBox w={64} h={14} />
          <div style={{ height: 'calc(12 * var(--scale))' }} />
          <SkeletonBox w="full" h={72} r={12} />
        </section>
        <section className="ss-detail" style={{ marginTop: 'calc(24 * var(--scale))' }}>
          <SkeletonBox w={96} h={14} />
          <div style={{ height: 'calc(12 * var(--scale))' }} />
          <SkeletonBox w="full" h={36} r={8} />
          <div style={{ height: 'calc(12 * var(--scale))' }} />
          {[0, 1].map((i) => (
            <div key={i} style={{ marginBottom: 'calc(12 * var(--scale))' }}>
              <SkeletonBox w="full" h={88} r={12} />
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
