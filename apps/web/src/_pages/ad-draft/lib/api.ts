import { AI_API_URL } from '../config/options';

import type { DraftRequest, DraftResult } from './types';

export type DraftErrorCode = 'rate_limited' | 'failed' | 'timeout' | 'network' | 'revision_limit' | 'busy' | 'daily_limit';

export class DraftError extends Error {
  code: DraftErrorCode;
  /** 서버가 작업을 받았는데 결과를 못 받았을 때만 있다. 이 작업은 `waitForDraft` 로 이어서 확인할 수 있다. */
  jobId?: string;

  constructor(code: DraftErrorCode, jobId?: string) {
    super(code);
    this.code = code;
    this.jobId = jobId;
  }
}

/** 요청이 서버에 닿았다(`generating`) / 결과 조회가 흔들려 다시 확인하는 중이다(`reconnecting`). */
export type DraftPhase = 'generating' | 'reconnecting';

const POLL_INTERVAL_MS = 1000;
const MAX_POLLS = 90;
// 조회가 일시적으로 실패(네트워크·5xx)해도 이 횟수까지는 같은 작업을 계속 확인한다.
const MAX_TRANSIENT_FAILURES = 3;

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

async function accept(created: Response): Promise<string> {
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
  return ((await created.json()) as { id: string }).id;
}

/**
 * 접수된 작업의 결과를 기다린다. 조회가 일시적으로 흔들려도(네트워크·5xx) 바로 실패로 보지 않고,
 * 연속으로 `MAX_TRANSIENT_FAILURES` 번을 넘기거나 시간이 다 되면 작업 번호를 실어 던진다 —
 * 호출한 쪽이 새 요청 없이(수정 횟수를 쓰지 않고) 이 함수를 다시 불러 이어 갈 수 있다.
 */
export async function waitForDraft(
  id: string,
  signal: AbortSignal,
  onPhase?: (phase: DraftPhase) => void,
  intervalMs = POLL_INTERVAL_MS,
): Promise<DraftResult> {
  let failures = 0;
  for (let attempt = 0; attempt < MAX_POLLS; attempt++) {
    await wait(intervalMs, signal);
    let response: Response | null = null;
    try {
      response = await fetch(`${AI_API_URL}/api/ad-drafts/${id}`, { signal });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') throw error;
    }
    if (response === null || response.status >= 500) {
      failures++;
      if (failures > MAX_TRANSIENT_FAILURES) throw new DraftError('network', id);
      onPhase?.('reconnecting');
      continue;
    }
    failures = 0;
    onPhase?.('generating');
    // 404(서버가 작업을 잃음)·4xx 는 이어 갈 수 없다.
    if (!response.ok) throw new DraftError('failed');
    const job = (await response.json()) as Partial<DraftResult> & { status: string };
    if (job.status === 'failed') throw new DraftError('failed');
    if (job.status === 'done') {
      if (!job.image || job.revisions === undefined || !job.maxRevisions) throw new DraftError('failed');
      return { id, image: job.image, revisions: job.revisions, maxRevisions: job.maxRevisions };
    }
  }
  throw new DraftError('timeout', id);
}

async function follow(created: Response, signal: AbortSignal, onPhase?: (phase: DraftPhase) => void): Promise<DraftResult> {
  const id = await accept(created);
  onPhase?.('generating');
  return waitForDraft(id, signal, onPhase);
}

function post(url: string, body: unknown, signal: AbortSignal) {
  return call(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal });
}

export async function generateDraft(request: DraftRequest, signal: AbortSignal, onPhase?: (phase: DraftPhase) => void): Promise<DraftResult> {
  return follow(await post(`${AI_API_URL}/api/ad-drafts`, request, signal), signal, onPhase);
}

export async function reviseDraft(id: string, instruction: string, signal: AbortSignal, onPhase?: (phase: DraftPhase) => void): Promise<DraftResult> {
  return follow(await post(`${AI_API_URL}/api/ad-drafts/${id}/revisions`, { instruction }, signal), signal, onPhase);
}
