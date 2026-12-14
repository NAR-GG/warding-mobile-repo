import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { fetchPlayerDetail } from 'warding-api/server';

import { DEFAULT_OG_IMAGES, INDEX_ROBOTS, NOINDEX_METADATA, failureMetadata } from '@/shared/lib';
import { isClientFetch, localeAlternates, localizedTitle } from '@/shared/lib/index.server';

export async function generatePlayerMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  if (await isClientFetch()) return {};
  const { id } = await params;
  const playerId = Number(id);
  if (!Number.isSafeInteger(playerId) || playerId <= 0) return NOINDEX_METADATA;
  const detail = await fetchPlayerDetail(playerId, { revalidate: 300 });
  if (!detail.ok) return failureMetadata(detail.failure);
  const { playerName, teamName, playerImageUrl } = detail.value;
  const [t, alternates] = await Promise.all([getTranslations('seo.player'), localeAlternates(`/player/${playerId}`)]);
  const values = { name: playerName, team: teamName };
  const title = t('title', values);
  const description = t('description', values);
  return {
    title: await localizedTitle(title),
    description,
    alternates,
    robots: INDEX_ROBOTS,
    openGraph: { title, description, url: alternates.canonical as string, type: 'profile', images: playerImageUrl ? [{ url: playerImageUrl }] : DEFAULT_OG_IMAGES },
  };
}
