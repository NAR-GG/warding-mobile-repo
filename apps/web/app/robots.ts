import type { MetadataRoute } from 'next';

const PRIVATE_PATHS = [
  '/api/',
  '/account-setting',
  '/calendar-setting',
  '/match-list-setting',
  '/my-activity',
  '/my-player',
  '/my-players',
  '/my-review',
  '/my-subscription-setting',
  '/mypage',
  '/notifications',
  '/profile-edit',
  '/subscription-feed',
  '/subscription-settings',
  '/withdraw',
  '/community/write',
  '/preview',
  '/download',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: PRIVATE_PATHS },
    sitemap: 'https://warding.kr/sitemap.xml',
  };
}
