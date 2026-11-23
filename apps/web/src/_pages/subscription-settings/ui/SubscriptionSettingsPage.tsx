import { getTranslations } from 'next-intl/server';
import {
  fetchAvailablePlayers,
  fetchAvailableTeams,
  fetchMyPlayerSubscriptions,
} from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';

import { PAGE_SIZE } from '../lib/pageSize';
import { SubscriptionSettingsHeader } from './SubscriptionSettingsHeader';
import { SubscriptionSettingsView } from './SubscriptionSettingsView';

/**
 * 구독 설정(팀·선수 구독 관리). 구독중 목록·전체 팀·선수 첫 페이지(200)를
 * 병렬로 받는다 — Dart `SubscriptionSettingsViewModel.load` 와 같다.
 */
export async function SubscriptionSettingsPage() {
  const t = await getTranslations('subscriptionSettings');
  const token = await readAuthToken();
  if (token === null) return <Notice>{t('loginRequired')}</Notice>;

  const opts = { token, cache: 'no-store' } as const;
  const [subscribed, teams, players] = await Promise.all([
    fetchMyPlayerSubscriptions(opts),
    fetchAvailableTeams(opts),
    fetchAvailablePlayers({ page: 0, size: PAGE_SIZE }, opts),
  ]);

  if (!subscribed.ok || !teams.ok || !players.ok) {
    const unauthorized = [subscribed, teams, players].some(
      (r) => !r.ok && r.failure.kind === 'unauthorized',
    );
    return <Notice>{unauthorized ? t('loginRequired') : t('loadFailed')}</Notice>;
  }

  return (
    <>
      <SubscriptionSettingsHeader />
      <SubscriptionSettingsView
        initialSubscribedPlayers={subscribed.value.filter((p) => p.subscribed)}
        initialTeams={teams.value}
        initialPlayersPage={players.value}
      />
    </>
  );
}

function Notice({ children }: { children: string }) {
  return (
    <>
      <SubscriptionSettingsHeader />
      <p className="activity-empty">{children}</p>
    </>
  );
}
