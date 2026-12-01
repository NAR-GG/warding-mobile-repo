import { SkeletonBox } from '@/shared/ui';

import { WithdrawHeader } from './WithdrawHeader';

/** 회원 탈퇴 로딩 — 닉네임이 들어가는 헤드라인과 경고 두 줄. */
export function WithdrawSkeleton() {
  return (
    <div className="withdraw-page">
      <WithdrawHeader />
      <div className="withdraw-body" aria-hidden="true">
        <SkeletonBox w={240} h={26} />
        <div style={{ height: 'calc(8 * var(--scale))' }} />
        <SkeletonBox w={180} h={26} />
        <div style={{ height: 'calc(28 * var(--scale))' }} />
        <SkeletonBox w="full" h={18} />
        <div style={{ height: 'calc(14 * var(--scale))' }} />
        <SkeletonBox w="full" h={18} />
      </div>
    </div>
  );
}
