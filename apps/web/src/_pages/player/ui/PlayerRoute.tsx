import { notFound } from 'next/navigation';

import { parseTab } from '../lib/tabs';

import { PlayerPage } from './PlayerPage';

export async function PlayerRoute({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { id } = await params;
  const { tab } = await searchParams;
  if (!/^[0-9]+$/.test(id)) notFound();
  const playerId = Number(id);
  if (!Number.isSafeInteger(playerId) || playerId <= 0) notFound();
  return <PlayerPage playerId={playerId} tab={parseTab(tab)} />;
}
