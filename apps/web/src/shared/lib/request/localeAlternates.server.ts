import 'server-only';

import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { getLocale } from 'next-intl/server';
import { LANG_HEADER } from 'warding-i18n';

import { englishPath, vietnamesePath } from '../seo';

export async function localeAlternates(path: string): Promise<NonNullable<Metadata['alternates']>> {
  const lang = (await headers()).get(LANG_HEADER);
  const paths = { en: englishPath(path), vi: vietnamesePath(path) };
  return {
    canonical: lang === 'en' || lang === 'vi' ? paths[lang] : path,
    languages: { 'ko-KR': path, en: paths.en, vi: paths.vi, 'x-default': path },
  };
}

export async function localizedTitle(title: string): Promise<Metadata['title']> {
  const locale = await getLocale();
  return locale !== 'ko' ? { absolute: `${title} | Warding` } : title;
}
