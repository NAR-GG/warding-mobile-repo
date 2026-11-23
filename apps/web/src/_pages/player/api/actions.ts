'use server';

import {
  fetchMatchSubscriptionStatus,
  fetchPlayerDetail,
  fetchPlayerWorldsReviews,
  fetchSubscribedMatchIds,
  sendPlayerCheer,
  subscribeMatch,
  subscribePlayer,
  unsubscribeMatch,
  unsubscribePlayer,
  updateMatchAlarms,
  updatePlayerAlarm,
} from 'warding-api/server';
import type { Failure, MatchAlarmFlags, PlayerDetail, PlayerReview } from 'warding-api';

import { readAuthToken } from '@/shared/auth/index.server';

export type ReviewsPage = { reviews: PlayerReview[]; hasNext: boolean };

/**
 * 월즈 한줄평 한 페이지. 스크롤이 바닥에 닿으면 클라이언트가 부른다.
 *
 * 비회원 조회가 열려 있어 토큰이 없어도 된다. 토큰이 있으면 `mine` 류가
 * 달라질 수 있어 캐시하지 않는다. 실패는 null 이고 화면이 '다시 시도' 를
 * 그린다(Dart `reviewsFailed`).
 */
export async function loadReviewsAction(
  playerId: number,
  page: number,
): Promise<ReviewsPage | null> {
  const token = await readAuthToken();
  const r = await fetchPlayerWorldsReviews(
    playerId,
    { page },
    token === null ? { revalidate: 30 } : { token, cache: 'no-store' },
  );
  return r.ok ? { reviews: r.value.reviews, hasNext: r.value.hasNext } : null;
}

// ── 쓰기·실시간(2단계) ─────────────────────────────────────

/**
 * 쓰기 결과. **로그인 필요와 일반 실패를 가른다** — 앞은 화면이 로그인으로
 * 보내고, 뒤는 되돌린다(Dart `FailureException` 을 `catch` 하던 자리).
 */
export type WriteResult = { kind: 'ok' } | { kind: 'unauthorized' } | { kind: 'failed' };

const isUnauthorized = (f: Failure) => f.kind === 'unauthorized';

const writeResult = (r: { ok: true } | { ok: false; failure: Failure }): WriteResult =>
  r.ok ? { kind: 'ok' } : isUnauthorized(r.failure) ? { kind: 'unauthorized' } : { kind: 'failed' };

/** 서버 액션은 클라이언트가 보낸 값을 그대로 믿으면 안 된다. */
const validId = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) > 0;

/**
 * 상세 다시 받기 — 5초 폴링과 탭 복귀가 부른다(Dart `refreshLive`).
 * 실패는 null 이고 화면은 이전 값을 그대로 둔다(Dart 도 로그만 남긴다).
 */
export async function refreshDetailAction(playerId: number): Promise<PlayerDetail | null> {
  if (!validId(playerId)) return null;
  const token = await readAuthToken();
  const r = await fetchPlayerDetail(
    playerId,
    token === null ? { revalidate: 0 } : { token, cache: 'no-store' },
  );
  return r.ok ? r.value : null;
}

/**
 * 선수 구독·해제. 구독하면 **서버 기본값(시작 켜짐·종료 꺼짐)과 다를 때만** 알림
 * 토글을 한 번 더 맞춘다(Dart `setSubscribed`). 구독은 됐는데 토글 맞추기만 실패하면
 * `partial` 이다(`unauthorized` 는 그 실패가 만료였는지).
 */
export async function setSubscribedAction(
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
    // **구독은 이미 됐다.** 알림 토글만 실패했으면(만료 포함) 호출부가 구독 상태를
    // 되돌리면 안 된다 — 서버는 구독 중인데 화면만 미구독이 된다. 만료 여부는 따로 알린다.
    return r.kind === 'ok' ? r : { kind: 'partial', unauthorized: r.kind === 'unauthorized' };
  }
  return { kind: 'ok' };
}

/** 구독 중인 선수의 시작/종료 알림 토글. */
export async function setPlayerAlarmsAction(
  playerId: number,
  startEnabled: boolean,
  endEnabled: boolean,
): Promise<WriteResult> {
  if (!validId(playerId)) return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  return writeResult(await updatePlayerAlarm(playerId, { startEnabled, endEnabled }, { token }));
}

export type CheerResult =
  | { kind: 'ok'; total: number; mine: number }
  /** 409(지금 솔랭 중이 아님)·400(범위 밖) — 다시 보내도 소용없다. */
  | { kind: 'rejected' }
  | { kind: 'unauthorized' }
  | { kind: 'failed' };

/** 솔랭 응원 전송. 한 번에 1~30 이다(Dart `maxPerRequest`). */
export async function sendCheerAction(playerId: number, count: number): Promise<CheerResult> {
  if (!validId(playerId) || !Number.isSafeInteger(count) || count < 1 || count > 30) {
    return { kind: 'failed' };
  }
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };

  const r = await sendPlayerCheer(playerId, count, { token });
  if (r.ok) return { kind: 'ok', total: r.value.total, mine: r.value.mine };
  if (isUnauthorized(r.failure)) return { kind: 'unauthorized' };
  const code = r.failure.statusCode;
  return code === 409 || code === 400 ? { kind: 'rejected' } : { kind: 'failed' };
}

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
