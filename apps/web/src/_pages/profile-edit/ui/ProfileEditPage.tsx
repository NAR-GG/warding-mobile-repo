import { fetchMyProfile, fetchOnboardingTeams } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';

import { ProfileEditForm } from './ProfileEditForm';
import { ProfileEditHeader } from './ProfileEditHeader';

/**
 * 마이페이지 '프로필 수정' — 열네 번째 웹뷰 전환 화면.
 *
 * 프로필은 사용자마다 달라 캐시하지 않고, 팀 목록은 모두에게 같아 한 시간
 * 캐시한다. 둘을 병렬로 받는다(Dart 도 `Future` 두 개를 같이 건다).
 */
export async function ProfileEditPage() {
  const token = await readAuthToken();
  if (token === null) return <Message>로그인이 필요합니다</Message>;

  const [me, teams] = await Promise.all([
    fetchMyProfile({ token, cache: 'no-store' }),
    fetchOnboardingTeams({ revalidate: 3600 }),
  ]);

  if (!me.ok) {
    return (
      <Message>
        {me.failure.kind === 'unauthorized'
          ? '로그인이 필요합니다'
          : '프로필을 불러오지 못했어요.'}
      </Message>
    );
  }
  if (!teams.ok) return <Message>팀 목록을 불러오지 못했어요.</Message>;

  return (
    <>
      <ProfileEditHeader />
      <ProfileEditForm profile={me.value} teams={teams.value} />
    </>
  );
}

function Message({ children }: { children: string }) {
  return (
    <>
      <ProfileEditHeader />
      <p className="activity-empty">{children}</p>
    </>
  );
}
