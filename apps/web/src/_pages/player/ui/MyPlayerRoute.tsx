import { parseTab } from '../lib/tabs';

import { MyPlayerTabPage } from './MyPlayerTabPage';

export async function MyPlayerRoute({
  searchParams,
}: {
  searchParams: Promise<{ id?: string | string[]; tab?: string | string[] }>;
}) {
  const { id, tab } = await searchParams;
  const raw = Array.isArray(id) ? id[0] : id;
  const parsed = raw !== undefined && /^[0-9]+$/.test(raw) ? Number(raw) : null;
  const playerId = parsed !== null && Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  return <MyPlayerTabPage playerId={playerId} tab={parseTab(tab)} />;
}
