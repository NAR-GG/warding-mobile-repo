import type { Metadata } from 'next';
import { fetchPostDetail } from 'warding-api/server';

import { NOINDEX_METADATA, failureMetadata } from '@/shared/lib';
import { isClientFetch } from '@/shared/lib/index.server';

export async function generatePostMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  if (await isClientFetch()) return {};
  const { id } = await params;
  const postId = Number(id);
  if (!Number.isFinite(postId)) return NOINDEX_METADATA;
  const result = await fetchPostDetail(postId, { revalidate: 300 });
  if (!result.ok) return failureMetadata(result.failure);
  const title = result.value.title;
  const description = `${title} - 와딩 커뮤니티`;
  const url = `/community/post/${postId}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: 'article' } };
}
