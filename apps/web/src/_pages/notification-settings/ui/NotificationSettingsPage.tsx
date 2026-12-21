import { fetchQuietHours } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';

import { NotificationSettingsBody } from './NotificationSettingsBody';
import { NotificationSettingsHeader } from './NotificationSettingsHeader';

export async function NotificationSettingsPage() {
  const token = await readAuthToken();
  const quiet = token === null ? null : await fetchQuietHours({ token, cache: 'no-store' });
  return (
    <>
      <NotificationSettingsHeader />
      <NotificationSettingsBody initial={quiet?.ok ? quiet.value : null} />
    </>
  );
}
