import { API_HOST, fetchMyPlayerSubscriptions, fetchMyProfile } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';
import { resolveImageUrl } from '@/shared/lib';

import './support-bot.css';

import { SupportChat } from './SupportChat';
import { SupportHeader } from './SupportHeader';

export async function SupportBotPage() {
  const token = await readAuthToken();
  const options = { token: token ?? undefined, cache: 'no-store' as const };
  const [profile, subscriptions] =
    token === null ? [null, null] : await Promise.all([fetchMyProfile(options), fetchMyPlayerSubscriptions(options)]);
  const me = profile?.ok ? profile.value : null;
  const account = me === null || me.id <= 0 ? null : { id: me.id, nickname: me.nickname, email: me.email };
  const players = subscriptions?.ok
    ? subscriptions.value.map((player) => ({
        id: player.playerId,
        name: player.playerName,
        imageUrl: resolveImageUrl(player.playerImageUrl, API_HOST),
      }))
    : [];

  return (
    <>
      <SupportHeader />
      <div className="support-bot" data-hide-nav>
        <SupportChat account={account} subscribed={players} />
      </div>
    </>
  );
}
