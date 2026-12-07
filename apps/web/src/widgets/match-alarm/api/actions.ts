'use server';

import {
  fetchMatchSubscriptionStatus,
  fetchSubscribedMatchIds,
  subscribeMatch,
  unsubscribeMatch,
  updateMatchAlarms,
} from 'warding-api/server';
import type { Failure, MatchAlarmFlags } from 'warding-api';

import { readAuthToken } from '@/shared/auth/index.server';

/** 쓰기 결과 — 로그인 필요와 일반 실패를 가른다. */
export type WriteResult = { kind: 'ok' } | { kind: 'unauthorized' } | { kind: 'failed' };

const writeResult = (r: { ok: true } | { ok: false; failure: Failure }): WriteResult =>
  r.ok ? { kind: 'ok' } : r.failure.kind === 'unauthorized' ? { kind: 'unauthorized' } : { kind: 'failed' };

/**
 * 이 경기를 이미 구독 중인가. 로그인하지 않았거나 조회가 실패하면 null — 화면은
 * 미구독으로 둔다(Dart `_loadMatchAlarm` 이 조회 실패를 삼킨다).
 */
export async function matchAlarmOnAction(matchId: string): Promise<boolean | null> {
  if (typeof matchId !== 'string' || matchId === '') return null;
  const token = await readAuthToken();
  if (token === null) return null;
  const r = await fetchSubscribedMatchIds({ token, cache: 'no-store' });
  return r.ok ? r.value.includes(matchId) : null;
}

/** 시트를 열 때 현재 토글을 읽는다. 못 읽으면 null 이고 기본값으로 연다(Dart 와 같다). */
export async function matchAlarmStatusAction(
  matchId: string,
): Promise<MatchAlarmFlags | null> {
  if (typeof matchId !== 'string' || matchId === '') return null;
  const token = await readAuthToken();
  if (token === null) return null;
  const r = await fetchMatchSubscriptionStatus(matchId, { token, cache: 'no-store' });
  if (!r.ok) return null;
  const { setStart, setEnd, liveEvent, kill, baron, dragon, tower, inhibitor } = r.value;
  return { setStart, setEnd, liveEvent, kill, baron, dragon, tower, inhibitor };
}

/** 경기 알림 등록(처음) 또는 토글 변경(이미 구독 중). */
export async function saveMatchAlarmAction(
  matchId: string,
  alreadySubscribed: boolean,
  flags: MatchAlarmFlags,
): Promise<WriteResult> {
  if (typeof matchId !== 'string' || matchId === '') return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  const r = alreadySubscribed
    ? await updateMatchAlarms(matchId, flags, { token })
    : await subscribeMatch(matchId, flags, { token });
  return writeResult(r);
}

/** 경기 알림 해제. */
export async function removeMatchAlarmAction(matchId: string): Promise<WriteResult> {
  if (typeof matchId !== 'string' || matchId === '') return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  return writeResult(await unsubscribeMatch(matchId, { token }));
}
