import 'server-only';

import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';

import { RSS_TYPES, englishPath, vietnamesePath } from '../seo';

export async function localeAlternates(path: string): Promise<NonNullable<Metadata['alternates']>> {
  const locale = await getLocale();
  const paths = { en: englishPath(path), vi: vietnamesePath(path) };
  return {
    canonical: locale === 'en' || locale === 'vi' ? paths[locale] : path,
    languages: { 'ko-KR': path, en: paths.en, vi: paths.vi, 'x-default': path },
    types: RSS_TYPES,
  };
}

export async function localizedTitle(title: string): Promise<Metadata['title']> {
  const locale = await getLocale();
  return locale !== 'ko' ? { absolute: `${title} | Warding` } : title;
}
