import type { Metadata } from 'next';
import type { Failure } from 'warding-api';

export const NOINDEX_METADATA: Metadata = { robots: { index: false, follow: false } };

export const INDEX_ROBOTS: Metadata['robots'] = { index: true, follow: true };

export const DEFAULT_OG_IMAGES = [{ url: '/opengraph-image.png', width: 1200, height: 630, alt: '와딩 Warding' }];

export const RSS_TYPES = { 'application/rss+xml': '/rss.xml' };

export function failureMetadata(failure: Failure): Metadata {
  const gone = failure.kind === 'noData' || (failure.kind === 'server' && failure.statusCode === 404);
  return gone ? NOINDEX_METADATA : { robots: INDEX_ROBOTS };
}

const prefixed = (prefix: string, path: string): string => (path === '/' ? prefix : `${prefix}${path}`);

export const stripLocalePrefix = (pathname: string): string => pathname.replace(/^\/(?:en|vi)(?=\/|$)/, '') || '/';

export const englishPath = (path: string): string => prefixed('/en', path);

export const vietnamesePath = (path: string): string => prefixed('/vi', path);
