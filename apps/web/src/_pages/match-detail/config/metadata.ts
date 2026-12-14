import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { fetchMatchInfo } from 'warding-api/server';

import { DEFAULT_OG_IMAGES, INDEX_ROBOTS, NOINDEX_METADATA, failureMetadata } from '@/shared/lib';
import { isClientFetch, localeAlternates, localizedTitle } from '@/shared/lib/index.server';

export async function generateMatchMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  if (await isClientFetch()) return {};
  const { id } = await params;
  if (!/^[0-9]{1,20}$/.test(id)) return NOINDEX_METADATA;
  const info = await fetchMatchInfo(id, { revalidate: 60 });
  if (!info.ok) return failureMetadata(info.failure);
  const { teamA, teamB, leagueInfo, date } = info.value;
  const [t, alternates] = await Promise.all([getTranslations('seo.match'), localeAlternates(`/match/${id}`)]);
  const title = `${teamA.teamName} vs ${teamB.teamName}`;
  const description = [leagueInfo, date, t('description', { title })].filter(Boolean).join(' · ');
  return {
    title: await localizedTitle(title),
    description,
    alternates,
    robots: INDEX_ROBOTS,
    openGraph: { title, description, url: alternates.canonical as string, type: 'website', images: DEFAULT_OG_IMAGES },
  };
}
