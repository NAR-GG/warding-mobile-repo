import type { MetadataRoute } from 'next';

const PATHS = ['/', '/schedule', '/community', '/notice', '/ads'];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((path) => ({
    url: `https://warding.kr${path}`,
    changeFrequency: path === '/' || path === '/schedule' ? 'daily' : 'weekly',
    priority: path === '/' ? 1 : 0.6,
  }));
}
