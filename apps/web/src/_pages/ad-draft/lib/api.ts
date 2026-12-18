import { AI_API_URL } from '../config/options';

import type { DraftRequest, DraftResult } from './types';

export type DraftErrorCode = 'rate_limited' | 'failed' | 'timeout' | 'network' | 'revision_limit' | 'busy' | 'daily_limit';

export class DraftError extends Error {
  code: DraftErrorCode;

  constructor(code: DraftErrorCode) {
    super(code);
    this.code = code;
  }
}

const POLL_INTERVAL_MS = 1000;
const MAX_POLLS = 90;

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('aborted', 'AbortError'));
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('aborted', 'AbortError'));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

async function call(url: string, init: RequestInit) {
  try {
    return await fetch(url, init);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new DraftError('network');
  }
}

async function follow(created: Response, signal: AbortSignal): Promise<DraftResult> {
  if (created.status === 429) {
    const body = (await created.json().catch(() => ({}))) as { error?: string };
    throw new DraftError(body.error === 'daily_limit' ? 'daily_limit' : 'rate_limited');
  }
  if (created.status === 503) throw new DraftError('rate_limited');
  if (created.status === 409) {
    const body = (await created.json().catch(() => ({}))) as { error?: string };
    throw new DraftError(body.error === 'busy' ? 'busy' : 'revision_limit');
  }
  if (!created.ok) throw new DraftError('failed');
  const { id } = (await created.json()) as { id: string };

  for (let attempt = 0; attempt < MAX_POLLS; attempt++) {
    await wait(POLL_INTERVAL_MS, signal);
    const response = await call(`${AI_API_URL}/api/ad-drafts/${id}`, { signal });
    if (!response.ok) throw new DraftError('failed');
    const job = (await response.json()) as Partial<DraftResult> & { status: string };
    if (job.status === 'failed') throw new DraftError('failed');
    if (job.status === 'done') {
      if (!job.image || job.revisions === undefined || !job.maxRevisions) throw new DraftError('failed');
      return { id, image: job.image, revisions: job.revisions, maxRevisions: job.maxRevisions };
    }
  }
  throw new DraftError('timeout');
}

function post(url: string, body: unknown, signal: AbortSignal) {
  return call(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal });
}

export async function generateDraft(request: DraftRequest, signal: AbortSignal): Promise<DraftResult> {
  return follow(await post(`${AI_API_URL}/api/ad-drafts`, request, signal), signal);
}

export async function reviseDraft(id: string, instruction: string, signal: AbortSignal): Promise<DraftResult> {
  return follow(await post(`${AI_API_URL}/api/ad-drafts/${id}/revisions`, { instruction }, signal), signal);
}
