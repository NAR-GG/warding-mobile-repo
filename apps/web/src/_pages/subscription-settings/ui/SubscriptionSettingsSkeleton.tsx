import { SkeletonBox } from '@/shared/ui';

import { SubscriptionSettingsHeader } from './SubscriptionSettingsHeader';

/** 구독 설정 로딩 — 탭바와 팀·선수 행. */
export function SubscriptionSettingsSkeleton() {
  return (
    <>
      <SubscriptionSettingsHeader />
      <div aria-hidden="true">
        <div className="ss-tabbar">
          <span style={{ display: 'flex', gap: 'calc(8 * var(--scale))', paddingLeft: 'calc(20 * var(--scale))' }}>
            <SkeletonBox w={56} h={32} r={16} />
            <SkeletonBox w={56} h={32} r={16} />
          </span>
        </div>
        {Array.from({ length: 8 }, (_, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'calc(12 * var(--scale))',
              padding: 'calc(10 * var(--scale)) calc(20 * var(--scale))',
            }}
          >
            <SkeletonBox w={36} h={36} r={18} />
            <span style={{ flex: 1 }}>
              <SkeletonBox w={110} h={14} />
            </span>
            <SkeletonBox w={60} h={28} r={14} />
          </div>
        ))}
      </div>
    </>
  );
}
