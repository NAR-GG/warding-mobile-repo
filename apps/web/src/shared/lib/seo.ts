import type { Metadata } from 'next';
import type { Failure } from 'warding-api';

export const NOINDEX_METADATA: Metadata = { robots: { index: false, follow: false } };

export function failureMetadata(failure: Failure): Metadata {
  const gone = failure.kind === 'noData' || (failure.kind === 'server' && failure.statusCode === 404);
  return gone ? NOINDEX_METADATA : {};
}

export const englishPath = (path: string): string => (path === '/' ? '/en' : `/en${path}`);
