import type { Metadata } from 'next';

const TITLE = '광고 안내 | 와딩';
const OG_IMAGES = [{ url: '/opengraph-image.png', width: 1200, height: 630, alt: '와딩 Warding' }];
const DESCRIPTION =
  '와딩 앱 스플래시·팝업·배너 광고 종류, 가격, 이미지 규격과 신청 방법을 안내해 드려요.';

export const adInfoMetadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords: ['와딩 광고', '와딩 광고 신청', 'LCK 광고', 'e스포츠 광고'],
  alternates: { canonical: '/ads' },
  robots: { index: true, follow: true },
  openGraph: { title: TITLE, description: DESCRIPTION, url: '/ads', type: 'website', siteName: '와딩', locale: 'ko_KR', images: OG_IMAGES },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: ['/twitter-image.png'] },
};
