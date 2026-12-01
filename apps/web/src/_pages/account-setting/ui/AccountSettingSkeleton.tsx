import { SkeletonBox } from '@/shared/ui';

import { AccountSettingHeader } from './AccountSettingHeader';

/** 계정 설정을 받는 동안 보이는 화면. 헤더는 실제 것을 써서 뒤로가기가 눌린다. */
export function AccountSettingSkeleton() {
  return (
    <>
      <AccountSettingHeader />
      <section className="account-card" aria-hidden="true">
        {[56, 150, 64].map((w, i) => (
          <div className="account-row" key={i}>
            <SkeletonBox w={48} h={14} />
            <SkeletonBox w={w} h={14} />
          </div>
        ))}
      </section>
    </>
  );
}
