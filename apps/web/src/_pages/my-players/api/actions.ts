'use server';

import { subscribePlayer, unsubscribePlayer, updatePlayerAlarm } from 'warding-api/server';
import type { Failure } from 'warding-api';

import { readAuthToken } from '@/shared/auth/index.server';

/** 서버 액션은 클라이언트가 보낸 값을 그대로 믿으면 안 된다. */
const validId = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) > 0;

/**
 * 쓰기 결과. **로그인 필요와 일반 실패를 가른다** — 앞은 화면이 로그인으로 보내고,
 * 뒤는 되돌린다(Dart `FailureException` 을 `catch` 하던 자리).
 */
export type WriteResult = { kind: 'ok' } | { kind: 'unauthorized' } | { kind: 'failed' };

const writeResult = (r: { ok: true } | { ok: false; failure: Failure }): WriteResult =>
  r.ok ? { kind: 'ok' } : r.failure.kind === 'unauthorized' ? { kind: 'unauthorized' } : { kind: 'failed' };

/**
 * 월즈 솔랭 구독·해제(Dart `MyPlayersViewModel.setSubscribed`).
 *
 * 구독하면 **서버 기본값(시작 켜짐·종료 꺼짐)과 다를 때만** 알림 토글을 한 번 더
 * 맞춘다. 구독은 됐는데 토글 맞추기만 실패하면 `partial` — 호출부가 구독 상태를
 * 되돌리면 서버(구독 중)와 화면(미구독)이 어긋난다. Dart 는 이 경우도 통째로
 * 되돌렸지만(`catch`), 같은 어긋남을 그대로 옮기지 않는다.
 */
export async function setPlayerSubscribedAction(
  playerId: number,
  subscribed: boolean,
  startEnabled: boolean,
  endEnabled: boolean,
): Promise<WriteResult | { kind: 'partial'; unauthorized: boolean }> {
  if (!validId(playerId)) return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };

  if (!subscribed) return writeResult(await unsubscribePlayer(playerId, { token }));

  const sub = await subscribePlayer(playerId, { token });
  if (!sub.ok) return writeResult(sub);
  if (!startEnabled || endEnabled) {
    const r = writeResult(await updatePlayerAlarm(playerId, { startEnabled, endEnabled }, { token }));
    return r.kind === 'ok' ? r : { kind: 'partial', unauthorized: r.kind === 'unauthorized' };
  }
  return { kind: 'ok' };
}

/** 구독 중인 선수의 시작/종료 알림 토글. */
export async function setPlayerAlarmAction(
  playerId: number,
  startEnabled: boolean,
  endEnabled: boolean,
): Promise<WriteResult> {
  if (!validId(playerId)) return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  return writeResult(await updatePlayerAlarm(playerId, { startEnabled, endEnabled }, { token }));
}
