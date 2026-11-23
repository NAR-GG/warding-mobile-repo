import 'server-only';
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
import {
  toPlayerSubscriptionPage,
  toPlayerSubscriptions,
  toTeamSubscriptions,
} from './mappers';
import type {
  PlayerAlarmUpdate,
  PlayerSubscription,
  PlayerSubscriptionPage,
  TeamAlarmUpdate,
  TeamSubscription,
} from './types';

const ME = `${API_BASE_URL}/mobile/me`;

/** 내 선수 구독(구독중인 선수 + 알림 플래그). 로그인 필수 — 호출부가 no-store. */
export function fetchMyPlayerSubscriptions(
  options: RequestOptions = {},
): Promise<Result<PlayerSubscription[]>> {
  return getJson(`${ME}/player-subscriptions`, toPlayerSubscriptions, options);
}

/** 구독 가능 선수(페이지). `page` 는 0부터. */
export function fetchAvailablePlayers(
  params: { page?: number; size?: number; query?: string; teamId?: number },
  options: RequestOptions = {},
): Promise<Result<PlayerSubscriptionPage>> {
  const q = new URLSearchParams();
  q.set('page', String(params.page ?? 0));
  q.set('size', String(params.size ?? 200));
  if (params.query) q.set('query', params.query);
  if (params.teamId !== undefined) q.set('teamId', String(params.teamId));
  return getJson(
    `${ME}/player-subscriptions/available-players?${q}`,
    toPlayerSubscriptionPage,
    options,
  );
}

/** 내 팀 알림 구독(구독 여부와 무관하게 전체가 올 수 있다 — 호출부가 subscribed 로 거른다). */
export function fetchMyTeamSubscriptions(
  options: RequestOptions = {},
): Promise<Result<TeamSubscription[]>> {
  return getJson(`${ME}/notification-subscriptions`, toTeamSubscriptions, options);
}

export function fetchAvailableTeams(
  options: RequestOptions = {},
): Promise<Result<TeamSubscription[]>> {
  return getJson(
    `${ME}/notification-subscriptions/available-teams`,
    toTeamSubscriptions,
    options,
  );
}

// ── 변경 ────────────────────────────────────────────────────────────
// **요청 형태는 Dart repository 에서 옮겼고 실측하지 못했다**(GET 만 캡처).
// Dart 는 2xx 면 성공으로 본다 — 본문이 비어도(`noData`) 객체가 아니어도(`parse`)
// 성공이다. 같은 기준으로 서버 상태 실패만 실패로 돌려준다.

function lenient(res: Result<unknown>): Result<void> {
  if (res.ok) return ok(undefined);
  const { kind } = res.failure;
  if (kind === 'noData' || kind === 'parse') return ok(undefined);
  return res as Result<void>;
}

export async function addPlayerSubscription(
  playerId: number,
  options: RequestOptions = {},
): Promise<Result<void>> {
  return lenient(
    await postJson(`${ME}/player-subscriptions`, (j) => j, { ...options, body: { playerId } }),
  );
}

export function removePlayerSubscription(
  playerId: number,
  options: RequestOptions = {},
): Promise<Result<void>> {
  return deleteJson(`${ME}/player-subscriptions/${playerId}`, options);
}

export async function setPlayerSubscriptionAlarm(
  playerId: number,
  body: PlayerAlarmUpdate,
  options: RequestOptions = {},
): Promise<Result<void>> {
  return lenient(
    await putJson(`${ME}/player-subscriptions/${playerId}`, (j) => j, { ...options, body }),
  );
}

export async function addTeamSubscription(
  teamId: number,
  options: RequestOptions = {},
): Promise<Result<void>> {
  return lenient(
    await postJson(`${ME}/notification-subscriptions`, (j) => j, { ...options, body: { teamId } }),
  );
}

export function removeTeamSubscription(
  teamId: number,
  options: RequestOptions = {},
): Promise<Result<void>> {
  return deleteJson(`${ME}/notification-subscriptions/${teamId}`, options);
}

export async function setTeamSubscriptionAlarm(
  teamId: number,
  body: TeamAlarmUpdate,
  options: RequestOptions = {},
): Promise<Result<void>> {
  return lenient(
    await putJson(`${ME}/notification-subscriptions/${teamId}`, (j) => j, { ...options, body }),
  );
}
