import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { DEFAULT_OG_IMAGES, INDEX_ROBOTS } from '@/shared/lib';
import { localeAlternates, localizedTitle } from '@/shared/lib/index.server';

export async function generateScheduleMetadata(): Promise<Metadata> {
  const [t, alternates] = await Promise.all([getTranslations('seo.schedule'), localeAlternates('/schedule')]);
  const title = t('title');
  const description = t('description');
  return {
    title: await localizedTitle(title),
    description,
    alternates,
    robots: INDEX_ROBOTS,
    openGraph: { title, description, url: alternates.canonical as string, type: 'website', images: DEFAULT_OG_IMAGES },
  };
}
