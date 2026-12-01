import { SkeletonBox } from '@/shared/ui';

import { ProfileEditHeader } from './ProfileEditHeader';

/** 프로필 수정 로딩 — 아바타·입력 두 칸·응원 팀 목록. */
export function ProfileEditSkeleton() {
  return (
    <>
      <ProfileEditHeader />
      <div aria-hidden="true">
        <div className="pe-avatar">
          <SkeletonBox w={113} h={113} r={57} />
        </div>
        <div className="pe-fields">
          {[0, 1].map((i) => (
            <div key={i} className="pe-field">
              <SkeletonBox w={48} h={13} />
              <div style={{ height: 'calc(8 * var(--scale))' }} />
              <SkeletonBox w="full" h={44} r={10} />
            </div>
          ))}
        </div>
        <ul className="pe-teams">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="pe-team" style={{ cursor: 'default' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 'calc(10 * var(--scale))' }}>
                <SkeletonBox w={28} h={28} r={14} />
                <SkeletonBox w={96} h={14} />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
