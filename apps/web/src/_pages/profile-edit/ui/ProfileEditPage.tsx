import { getTranslations } from 'next-intl/server';
import { fetchMyProfile, fetchOnboardingTeams } from 'warding-api/server';

import { AuthRecover } from '@/shared/auth';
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
  const t = await getTranslations('profileEdit');
  const token = await readAuthToken();
  if (token === null) return <Message recover="missing">{t('loginRequired')}</Message>;

  const [me, teams] = await Promise.all([
    fetchMyProfile({ token, cache: 'no-store' }),
    fetchOnboardingTeams({ revalidate: 3600 }),
  ]);

  if (!me.ok) {
    return (
      <Message recover={me.failure.kind === 'unauthorized' ? 'rejected' : undefined}>
        {me.failure.kind === 'unauthorized' ? t('loginRequired') : t('loadFailed')}
      </Message>
    );
  }
  if (!teams.ok) return <Message>{t('teamsLoadFailed')}</Message>;

  return (
    <>
      <ProfileEditHeader />
      <ProfileEditForm profile={me.value} teams={teams.value} />
    </>
  );
}

function Message({
  children,
  recover,
}: {
  children: string;
  /** 인증 실패면 앱 안에서 먼저 복구를 시도한다(`AuthRecover`). */
  recover?: 'rejected' | 'missing';
}) {
  const text = <p className="activity-empty">{children}</p>;
  return (
    <>
      <ProfileEditHeader />
      {recover ? <AuthRecover reason={recover}>{text}</AuthRecover> : text}
    </>
  );
}
