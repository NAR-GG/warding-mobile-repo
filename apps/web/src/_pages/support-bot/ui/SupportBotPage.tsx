import { fetchMyProfile } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';

import './support-bot.css';

import { SupportChat } from './SupportChat';
import { SupportHeader } from './SupportHeader';

export async function SupportBotPage() {
  const token = await readAuthToken();
  const profile = token === null ? null : await fetchMyProfile({ token, cache: 'no-store' });
  const me = profile?.ok ? profile.value : null;
  const account = me === null || me.id <= 0 ? null : { id: me.id, nickname: me.nickname, email: me.email };

  return (
    <>
      <SupportHeader />
      <div className="support-bot" data-hide-nav>
        <SupportChat account={account} />
      </div>
    </>
  );
}
