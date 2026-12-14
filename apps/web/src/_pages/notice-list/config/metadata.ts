import type { Metadata } from 'next';

import { DEFAULT_OG_IMAGES, INDEX_ROBOTS, RSS_TYPES } from '@/shared/lib';

export const noticeListMetadata: Metadata = {
  title: '공지사항',
  description: '와딩 서비스의 새 소식과 업데이트, 점검 안내를 확인하세요.',
  alternates: { canonical: '/notice', types: RSS_TYPES },
  robots: INDEX_ROBOTS,
  openGraph: { title: '공지사항', description: '와딩 서비스의 새 소식과 업데이트, 점검 안내를 확인하세요.', url: '/notice', type: 'website', images: DEFAULT_OG_IMAGES },
};
