import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: 'https://warding.kr/', changeFrequency: 'weekly', priority: 1 },
    { url: 'https://warding.kr/ads', changeFrequency: 'monthly', priority: 0.5 },
  ];
}
