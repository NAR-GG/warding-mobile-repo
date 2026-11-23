'use server';

import type { PlayerSubscriptionPage } from 'warding-api';
import {
  addPlayerSubscription,
  addTeamSubscription,
  fetchAvailablePlayers,
  removePlayerSubscription,
  removeTeamSubscription,
} from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';
import { PAGE_SIZE } from '../lib/pageSize';

export type ActionResult<T> =
  | { kind: 'ok'; value: T }
  | { kind: 'unauthorized' }
  | { kind: 'failed' };

const isId = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n > 0;

/** 선수 검색·다음 페이지. 서버 검색어는 최대 길이만 자른다. */
export async function fetchPlayersPageAction(
  query: string,
  page: number,
): Promise<ActionResult<PlayerSubscriptionPage>> {
  if (!Number.isInteger(page) || page < 0) return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  const r = await fetchAvailablePlayers(
    { page, size: PAGE_SIZE, ...(query.trim() ? { query: query.trim().slice(0, 100) } : {}) },
    { token, cache: 'no-store' },
  );
  if (r.ok) return { kind: 'ok', value: r.value };
  return r.failure.kind === 'unauthorized' ? { kind: 'unauthorized' } : { kind: 'failed' };
}

/** `subscribe` 는 토글 **후** 상태다 — true 면 구독, false 면 해제. */
export async function setPlayerSubscribedAction(
  playerId: number,
  subscribe: boolean,
): Promise<ActionResult<null>> {
  if (!isId(playerId)) return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  const r = subscribe
    ? await addPlayerSubscription(playerId, { token })
    : await removePlayerSubscription(playerId, { token });
  if (r.ok) return { kind: 'ok', value: null };
  return r.failure.kind === 'unauthorized' ? { kind: 'unauthorized' } : { kind: 'failed' };
}

export async function setTeamSubscribedAction(
  teamId: number,
  subscribe: boolean,
): Promise<ActionResult<null>> {
  if (!isId(teamId)) return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  const r = subscribe
    ? await addTeamSubscription(teamId, { token })
    : await removeTeamSubscription(teamId, { token });
  if (r.ok) return { kind: 'ok', value: null };
  return r.failure.kind === 'unauthorized' ? { kind: 'unauthorized' } : { kind: 'failed' };
}
