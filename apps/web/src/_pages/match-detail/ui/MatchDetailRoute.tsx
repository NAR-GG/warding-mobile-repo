import { notFound } from 'next/navigation';

import { MatchDetailPage } from './MatchDetailPage';

type Search = { tab?: string; set?: string };

export async function MatchDetailRoute({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Search>;
}) {
  const { id } = await params;
  if (!/^[0-9]{1,20}$/.test(id)) notFound();
  return <MatchDetailPage matchId={id} searchParams={searchParams} />;
}
