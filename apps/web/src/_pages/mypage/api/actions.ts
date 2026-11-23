'use server';

import type { QuietHours } from 'warding-api';
import { updateQuietHours } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';

export type QuietHoursResult =
  | { kind: 'ok'; value: QuietHours }
  | { kind: 'unauthorized' }
  | { kind: 'failed' };

/** `HH:mm` 이고 분이 5의 배수. 어긋나면 서버가 400 을 주므로 왕복 전에 막는다. */
const valid = (t: unknown): t is string =>
  typeof t === 'string' && /^([01]\d|2[0-3]):[0-5][05]$/.test(t);

/**
 * 잠자기 설정 저장. 서버가 세 필드를 모두 요구하므로 항상 전체를 보낸다
 * (Dart `QuietHoursRepositoryImpl.update` 와 같다).
 *
 * **실서버에 쏴 보지 않았다** — 요청 모양은 Dart 에서 옮겼을 뿐이다.
 */
export async function saveQuietHoursAction(next: QuietHours): Promise<QuietHoursResult> {
  if (typeof next.enabled !== 'boolean' || !valid(next.start) || !valid(next.end)) {
    return { kind: 'failed' };
  }
  if (next.enabled && next.start === next.end) return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  const r = await updateQuietHours(next, { token, cache: 'no-store' });
  if (r.ok) return { kind: 'ok', value: r.value };
  return r.failure.kind === 'unauthorized' ? { kind: 'unauthorized' } : { kind: 'failed' };
}
