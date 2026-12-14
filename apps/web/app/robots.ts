import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: ['/$', '/ads', '/_next/', '/landing/', '/icon.png', '/opengraph-image', '/twitter-image', '/llms.txt'], disallow: '/' },
    sitemap: 'https://warding.kr/sitemap.xml',
  };
}
