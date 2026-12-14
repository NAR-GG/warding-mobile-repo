import type { Metadata } from 'next';
import type { Failure } from 'warding-api';

export const NOINDEX_METADATA: Metadata = { robots: { index: false, follow: false } };

export function failureMetadata(failure: Failure): Metadata {
  const gone = failure.kind === 'noData' || (failure.kind === 'server' && failure.statusCode === 404);
  return gone ? NOINDEX_METADATA : {};
}

const prefixed = (prefix: string, path: string): string => (path === '/' ? prefix : `${prefix}${path}`);

export const englishPath = (path: string): string => prefixed('/en', path);

export const vietnamesePath = (path: string): string => prefixed('/vi', path);
