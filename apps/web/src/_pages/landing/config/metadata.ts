import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

import { localeAlternates } from '@/shared/lib/index.server';

const OG_IMAGES = [{ url: '/opengraph-image.png', width: 1200, height: 630, alt: '와딩 Warding' }];
const OG_LOCALES: Record<string, string> = { ko: 'ko_KR', en: 'en_US', vi: 'vi_VN' };
const KO_KEYWORDS = ['와딩', 'Warding', 'LCK', '월즈', '롤 경기 일정', '솔랭 알림', 'e스포츠', '롤 앱'];

export async function generateLandingMetadata(): Promise<Metadata> {
  const [t, locale, alternates] = await Promise.all([getTranslations('landing'), getLocale(), localeAlternates('/')]);
  const title = t('meta.title');
  const description = t('meta.description');
  const url = alternates.canonical as string;
  return {
    title: { absolute: title },
    description,
    ...(locale === 'ko' ? { keywords: KO_KEYWORDS } : {}),
    alternates: { ...alternates, types: { 'application/rss+xml': '/rss.xml' } },
    robots: { index: true, follow: true },
    openGraph: { title, description, url, type: 'website', siteName: '와딩', locale: OG_LOCALES[locale] ?? 'en_US', images: OG_IMAGES },
    twitter: { card: 'summary_large_image', title, description, images: ['/twitter-image.png'] },
  };
}
