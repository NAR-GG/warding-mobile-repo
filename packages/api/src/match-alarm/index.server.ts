import {
  API_BASE_URL,
  deleteJson,
  getJson,
  postJson,
  putJson,
  type RequestOptions,
  type Result,
} from '../client';
import { ok } from '../failure';
import { isObject } from '../json';
import { toMatchAlarmBody, toMatchIds, toMatchSubscriptionStatus } from './mappers';
import type { MatchAlarmFlags, MatchSubscriptionStatus } from './types';

/**
 * 경기 알림 API — Flutter `match_subscription_repository_impl.dart` 와 같다.
 *
 * **전부 로그인 필수다.** 쓰기는 응답 본문을 안 읽으므로 본문 없는 성공(204·빈
 * 본문)을 성공으로 되돌린다 — `request` 는 그걸 `noData` 실패로 분류한다.
 *
 * **쓰기 요청 형태는 실서버로 확인하지 못했다**(토큰 없이는 못 부른다). Dart 코드의
 * 본문을 그대로 따랐다.
 */
const base = `${API_BASE_URL}/mobile/me/match-subscriptions`;

async function emptyOk<T>(p: Promise<Result<T>>): Promise<Result<void>> {
  const r = await p;
  if (r.ok) return ok(undefined);
  return r.failure.kind === 'noData' ? ok(undefined) : r;
}

/** 구독 중인 경기 id. */
export function fetchSubscribedMatchIds(
  options: RequestOptions = {},
): Promise<Result<string[]>> {
  return getJson(base, toMatchIds, options);
}

/** 한 경기의 알림 토글 상태. 구독 중이 아니면 `subscribed=false` 와 기본값이 온다. */
export function fetchMatchSubscriptionStatus(
  matchId: string,
  options: RequestOptions = {},
): Promise<Result<MatchSubscriptionStatus>> {
  return getJson(
    `${base}/${encodeURIComponent(matchId)}`,
    (json) => {
      if (!isObject(json)) throw new TypeError('match-subscription: 객체가 아니다');
      return toMatchSubscriptionStatus(json);
    },
    options,
  );
}

/** 경기 알림 구독(이미 구독 중이면 멱등). */
export function subscribeMatch(
  matchId: string,
  flags: MatchAlarmFlags,
  options: RequestOptions = {},
): Promise<Result<void>> {
  return emptyOk(
    postJson(base, () => undefined, { ...options, body: { matchId, ...toMatchAlarmBody(flags) } }),
  );
}

/** 구독 중인 경기의 토글 변경. */
export function updateMatchAlarms(
  matchId: string,
  flags: MatchAlarmFlags,
  options: RequestOptions = {},
): Promise<Result<void>> {
  return emptyOk(
    putJson(`${base}/${encodeURIComponent(matchId)}`, () => undefined, {
      ...options,
      body: toMatchAlarmBody(flags),
    }),
  );
}

/** 경기 알림 해제. */
export function unsubscribeMatch(
  matchId: string,
  options: RequestOptions = {},
): Promise<Result<void>> {
  return deleteJson(`${base}/${encodeURIComponent(matchId)}`, options);
}
