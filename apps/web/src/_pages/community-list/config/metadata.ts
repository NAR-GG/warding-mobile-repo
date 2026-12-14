import type { Metadata } from 'next';

import { DEFAULT_OG_IMAGES, INDEX_ROBOTS, RSS_TYPES } from '@/shared/lib';

export const communityListMetadata: Metadata = {
  title: '커뮤니티',
  description: 'LCK·월즈 팬들이 경기와 선수 이야기를 나누는 와딩 커뮤니티입니다.',
  alternates: { canonical: '/community', types: RSS_TYPES },
  robots: INDEX_ROBOTS,
  openGraph: { title: '커뮤니티', description: 'LCK·월즈 팬들이 경기와 선수 이야기를 나누는 와딩 커뮤니티입니다.', url: '/community', type: 'website', images: DEFAULT_OG_IMAGES },
};
