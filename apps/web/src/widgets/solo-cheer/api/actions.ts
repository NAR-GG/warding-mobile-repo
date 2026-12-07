'use server';

import { sendPlayerCheer } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';

export type CheerResult =
  | { kind: 'ok'; total: number; mine: number }
  /** 409(지금 솔랭 중이 아님)·400(범위 밖) — 다시 보내도 소용없다. */
  | { kind: 'rejected' }
  | { kind: 'unauthorized' }
  | { kind: 'failed' };

/** 서버 액션은 클라이언트가 보낸 값을 그대로 믿으면 안 된다. */
const validId = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) > 0;

/** 솔랭 응원 전송. 한 번에 1~30 이다(Dart `maxPerRequest`). */
export async function sendCheerAction(playerId: number, count: number): Promise<CheerResult> {
  if (!validId(playerId) || !Number.isSafeInteger(count) || count < 1 || count > 30) {
    return { kind: 'failed' };
  }
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };

  const r = await sendPlayerCheer(playerId, count, { token });
  if (r.ok) return { kind: 'ok', total: r.value.total, mine: r.value.mine };
  if (r.failure.kind === 'unauthorized') return { kind: 'unauthorized' };
  const code = r.failure.statusCode;
  return code === 409 || code === 400 ? { kind: 'rejected' } : { kind: 'failed' };
}
