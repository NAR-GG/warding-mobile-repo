import type { Metadata } from 'next';

const TITLE = '와딩 - LCK·월즈 경기 일정과 솔랭 알림';
const OG_IMAGES = [{ url: '/opengraph-image.png', width: 1200, height: 630, alt: '와딩 Warding' }];
const DESCRIPTION =
  '응원하는 팀과 선수의 경기 일정, 솔랭 소식을 와딩에서 가장 먼저 만나세요. LCK·월즈 일정, 선수 솔랭 알림, 위젯까지.';

export const landingMetadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords: ['와딩', 'Warding', 'LCK', '월즈', '롤 경기 일정', '솔랭 알림', 'e스포츠', '롤 앱'],
  alternates: { canonical: '/', types: { 'application/rss+xml': '/rss.xml' } },
  robots: { index: true, follow: true },
  openGraph: { title: TITLE, description: DESCRIPTION, url: '/', type: 'website', siteName: '와딩', locale: 'ko_KR', images: OG_IMAGES },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: ['/twitter-image.png'] },
};
