import type { ErrorEvent } from '@sentry/browser';

const IGNORED_ERRORS = [
  'ResizeObserver loop limit exceeded',
  'ResizeObserver loop completed with undelivered notifications.',
];

export const ignoreErrors: string[] = IGNORED_ERRORS;

export function stripQuery(url: string): string {
  return url.split(/[?#]/)[0] ?? url;
}

export function scrubEvent(event: ErrorEvent): ErrorEvent {
  delete event.user;
  if (event.request === undefined) return event;
  if (event.request.url !== undefined) event.request.url = stripQuery(event.request.url);
  delete event.request.cookies;
  delete event.request.headers;
  delete event.request.query_string;
  return event;
}
