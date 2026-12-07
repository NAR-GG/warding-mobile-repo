'use server';

import type {
  PlayerAlarmUpdate,
  PlayerSubscription,
  TeamAlarmUpdate,
  TeamSubscription,
} from 'warding-api';
import {
  fetchMyPlayerSubscriptions,
  fetchMyTeamSubscriptions,
  setPlayerSubscriptionAlarm,
  setTeamSubscriptionAlarm,
} from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';

export type MySubscriptions = { teams: TeamSubscription[]; players: PlayerSubscription[] };

export type ActionResult<T> =
  | { kind: 'ok'; value: T }
  | { kind: 'unauthorized' }
  | { kind: 'failed' };

const isId = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n > 0;

/** 구독 화면에서 돌아올 때 최신 구독 목록을 다시 받는다(Dart `load`). */
export async function loadMySubscriptionsAction(): Promise<ActionResult<MySubscriptions>> {
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  const [t, p] = await Promise.all([
    fetchMyTeamSubscriptions({ token, cache: 'no-store' }),
    fetchMyPlayerSubscriptions({ token, cache: 'no-store' }),
  ]);
  for (const r of [t, p]) {
    if (!r.ok) return r.failure.kind === 'unauthorized' ? { kind: 'unauthorized' } : { kind: 'failed' };
  }
  if (!t.ok || !p.ok) return { kind: 'failed' };
  return { kind: 'ok', value: { teams: t.value.filter((x) => x.subscribed), players: p.value } };
}

export async function saveTeamAlarmAction(
  teamId: number,
  body: TeamAlarmUpdate,
): Promise<ActionResult<null>> {
  if (!isId(teamId)) return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  const r = await setTeamSubscriptionAlarm(teamId, body, { token });
  if (r.ok) return { kind: 'ok', value: null };
  return r.failure.kind === 'unauthorized' ? { kind: 'unauthorized' } : { kind: 'failed' };
}

export async function savePlayerAlarmAction(
  playerId: number,
  body: PlayerAlarmUpdate,
): Promise<ActionResult<null>> {
  if (!isId(playerId)) return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  const r = await setPlayerSubscriptionAlarm(playerId, body, { token });
  if (r.ok) return { kind: 'ok', value: null };
  return r.failure.kind === 'unauthorized' ? { kind: 'unauthorized' } : { kind: 'failed' };
}
