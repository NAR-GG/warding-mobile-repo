import type { MetadataRoute } from 'next';
import { fetchMatches, fetchNotices, fetchPosts } from 'warding-api/server';

import { MATCH_PAGE_SIZE, collectMatches } from '@/_app/config/matchSitemap';
import { englishPath, vietnamesePath } from '@/shared/lib';

const ORIGIN = 'https://warding.kr';
const CACHE = { revalidate: 3600 };

export const revalidate = 3600;

type Entry = MetadataRoute.Sitemap[number];

const entry = (path: string, extra: Partial<Entry> = {}): Entry => ({ url: `${ORIGIN}${path}`, ...extra });

function multilingual(path: string, extra: Partial<Entry> = {}): Entry[] {
  const languages = {
    'ko-KR': `${ORIGIN}${path}`,
    en: `${ORIGIN}${englishPath(path)}`,
    vi: `${ORIGIN}${vietnamesePath(path)}`,
    'x-default': `${ORIGIN}${path}`,
  };
  return [path, englishPath(path), vietnamesePath(path)].map((p) => entry(p, { ...extra, alternates: { languages } }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [matches, posts, notices] = await Promise.all([
    collectMatches(
      async ({ from, cursor }) => fetchMatches({ league: 'ALL', size: MATCH_PAGE_SIZE, from, cursor }, CACHE),
      new Date().getFullYear() + 1,
    ),
    fetchPosts({ size: 100 }, CACHE),
    fetchNotices({ size: 100 }, CACHE),
  ]);
  return [
    ...multilingual('/', { changeFrequency: 'daily', priority: 1 }),
    ...multilingual('/schedule', { changeFrequency: 'daily', priority: 0.6 }),
    entry('/community', { changeFrequency: 'weekly', priority: 0.6 }),
    entry('/notice', { changeFrequency: 'weekly', priority: 0.6 }),
    entry('/ads', { changeFrequency: 'weekly', priority: 0.6 }),
    ...matches.flatMap((m) => multilingual(`/match/${m.id}`, { lastModified: m.date })),
    ...(posts.ok ? posts.value.posts.map((p) => entry(`/community/post/${p.id}`, p.createdAt ? { lastModified: p.createdAt } : {})) : []),
    ...(notices.ok ? notices.value.notices.map((n) => entry(`/notice/${n.id}`, n.publishedAt ? { lastModified: n.publishedAt } : {})) : []),
  ];
}
