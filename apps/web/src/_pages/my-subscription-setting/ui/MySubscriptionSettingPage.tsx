import { getTranslations } from 'next-intl/server';
import { fetchMyPlayerSubscriptions, fetchMyTeamSubscriptions } from 'warding-api/server';

import { AuthRecover } from '@/shared/auth';
import { readAuthToken } from '@/shared/auth/index.server';

import { MySubscriptionSettingHeader } from './MySubscriptionSettingHeader';
import { MySubscriptionSettingForm } from './MySubscriptionSettingForm';

/**
 * 마이페이지 '마이 구독 설정' — 알림 세부 설정(팀·선수)과 구독 관리 진입.
 *
 * 구독 정보는 사용자마다 달라 캐시하지 않는다. 비로그인이면 Dart 와 같이 알림
 * 섹션을 숨기고 로그인 안내만 둔다.
 */
export async function MySubscriptionSettingPage() {
  const t = await getTranslations('mySubscriptionSetting');
  const token = await readAuthToken();
  if (token === null) return <Notice recover="missing">{t('loginRequired')}</Notice>;

  const [teams, players] = await Promise.all([
    fetchMyTeamSubscriptions({ token, cache: 'no-store' }),
    fetchMyPlayerSubscriptions({ token, cache: 'no-store' }),
  ]);

  if (!teams.ok || !players.ok) {
    const unauthorized =
      (!teams.ok && teams.failure.kind === 'unauthorized') ||
      (!players.ok && players.failure.kind === 'unauthorized');
    return (
      <Notice recover={unauthorized ? 'rejected' : undefined}>
        {unauthorized ? t('loginRequired') : t('loadFailed')}
      </Notice>
    );
  }

  return (
    <>
      <MySubscriptionSettingHeader />
      <MySubscriptionSettingForm
        initialTeams={teams.value.filter((team) => team.subscribed)}
        initialPlayers={players.value}
      />
    </>
  );
}

function Notice({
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
      <MySubscriptionSettingHeader />
      {recover ? <AuthRecover reason={recover}>{text}</AuthRecover> : text}
    </>
  );
}
