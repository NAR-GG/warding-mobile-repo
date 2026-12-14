import type { Metadata } from 'next';
import { fetchNotices } from 'warding-api/server';

import { DEFAULT_OG_IMAGES, INDEX_ROBOTS, NOINDEX_METADATA, RSS_TYPES, failureMetadata } from '@/shared/lib';
import { isClientFetch } from '@/shared/lib/index.server';

export async function generateNoticeMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  if (await isClientFetch()) return {};
  const { id } = await params;
  const noticeId = Number(id);
  if (!Number.isFinite(noticeId)) return NOINDEX_METADATA;
  const result = await fetchNotices({ size: 100 }, { revalidate: 300 });
  if (!result.ok) return failureMetadata(result.failure);
  const notice = result.value.notices.find((n) => n.id === noticeId);
  if (!notice) return NOINDEX_METADATA;
  const description = `${notice.title} - 와딩 공지사항`;
  const url = `/notice/${noticeId}`;
  return {
    title: notice.title,
    description,
    alternates: { canonical: url, types: RSS_TYPES },
    robots: INDEX_ROBOTS,
    openGraph: { title: notice.title, description, url, type: 'article', images: DEFAULT_OG_IMAGES },
  };
}
