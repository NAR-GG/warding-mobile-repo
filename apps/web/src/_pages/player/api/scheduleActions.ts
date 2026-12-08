'use server';

import { reportPlayerSchedule } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';

import { toServerReport } from '../lib/schedule/reportInput';
import type { WriteResult } from './actions';

/**
 * 일정 제보. 서버가 **출처 링크를 필수**로 요구하고 운영 승인 전에는 제보한 본인에게만 보인다.
 * 입력은 클라이언트 값이라 `toServerReport` 로 한 번 더 검증한다(로그인 없음 → `unauthorized`,
 * 입력이 어긋나면 서버로 보내지 않고 `failed`).
 */
export async function reportScheduleAction(playerId: number, report: unknown): Promise<WriteResult> {
  if (!Number.isSafeInteger(playerId) || playerId <= 0) return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  const body = toServerReport(report);
  if (body === null) return { kind: 'failed' };
  const r = await reportPlayerSchedule(playerId, body, { token });
  if (r.ok) return { kind: 'ok' };
  return r.failure.kind === 'unauthorized' ? { kind: 'unauthorized' } : { kind: 'failed' };
}
