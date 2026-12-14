import 'server-only';

import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { getLocale } from 'next-intl/server';
import { LANG_HEADER } from 'warding-i18n';

import { englishPath } from '../seo';

export async function localeAlternates(path: string): Promise<NonNullable<Metadata['alternates']>> {
  const english = (await headers()).get(LANG_HEADER) === 'en';
  return {
    canonical: english ? englishPath(path) : path,
    languages: { 'ko-KR': path, en: englishPath(path), 'x-default': path },
  };
}

export async function localizedTitle(title: string): Promise<Metadata['title']> {
  const locale = await getLocale();
  return locale === 'en' ? { absolute: `${title} | Warding` } : title;
}
