import type { Metadata, Viewport } from 'next';

import colors from 'warding-design-tokens/build/colors.json';

/**
 * 앱 전역 메타데이터·뷰포트.
 *
 * 루트 레이아웃이 이것을 re-export 한다 — `app/` 은 Next 가 경로로 해석하는
 * 파일만 두고, 설정 자체는 `_app` 레이어가 갖는다.
 */
export const metadata: Metadata = {
  metadataBase: new URL('https://warding.kr'),
  title: { default: '와딩 Warding - LCK·월즈 경기 일정과 솔랭 알림', template: '%s | 와딩' },
  description: '응원하는 팀과 선수의 경기 일정, 솔랭 소식을 가장 먼저 알려주는 e스포츠 팬 앱, 와딩.',
  applicationName: '와딩',
  alternates: { types: { 'application/rss+xml': '/rss.xml' } },
  openGraph: {
    type: 'website',
    siteName: '와딩',
    locale: 'ko_KR',
    images: [{ url: '/opengraph-image.png', width: 1200, height: 630, alt: '와딩 Warding' }],
  },
  twitter: { card: 'summary_large_image', images: ['/twitter-image.png'] },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // 웹뷰 안에서 확대가 되면 네이티브 화면과 이질감이 생긴다.
  maximumScale: 1,
  userScalable: false,
  // 웹뷰가 홈 인디케이터 영역까지 이어지므로(`bottom: false`) 하단 고정 바가 `env(safe-area-inset-bottom)`
  // 을 쓸 수 있게 한다 — 네이티브 `SafeArea` 가 바를 인디케이터 위로 띄우는 것과 같은 결과다.
  viewportFit: 'cover',
  // `<meta name="theme-color">` 는 CSS 변수를 쓸 수 없는 자리다. 색을 손으로
  // 적으면 토큰이 바뀔 때 조용히 갈리므로 생성된 값에서 끌어온다.
  themeColor: colors.narDark800,
};
