'use client';

import { useEffect } from 'react';

import { ignoreErrors, scrubEvent } from './scrub';

const DSN = process.env.NEXT_PUBLIC_SENTRY_DSN ?? '';
const RELEASE = process.env.NEXT_PUBLIC_RELEASE ?? '';
const TRACES_SAMPLE_RATE = 0.1;
const IDLE_TIMEOUT_MS = 4000;

async function startMonitoring(): Promise<void> {
  const Sentry = await import('@sentry/browser');
  if (Sentry.getClient() !== undefined) return;
  Sentry.init({
    dsn: DSN,
    environment: 'production',
    release: RELEASE === '' ? undefined : RELEASE,
    ignoreErrors,
    tracesSampleRate: TRACES_SAMPLE_RATE,
    tracePropagationTargets: [],
    integrations: [Sentry.browserTracingIntegration()],
    beforeSend: scrubEvent,
  });
  Sentry.setTag('webview', 'WardingBridge' in window ? 'app' : 'browser');
}

export function WebMonitoring(): null {
  useEffect(() => {
    if (DSN === '') return;
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => void startMonitoring(), { timeout: IDLE_TIMEOUT_MS });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(() => void startMonitoring(), 2000);
    return () => window.clearTimeout(timer);
  }, []);

  return null;
}
