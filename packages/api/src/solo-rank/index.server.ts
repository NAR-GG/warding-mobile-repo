import { API_BASE_URL, getJson, type RequestOptions, type Result } from '../client';
import { toPlayerSubscriptions, toSoloRankSnapshot } from './mappers';
import type { PlayerSubscription, SoloRankSnapshot } from './types';

/**
 * 내 솔랭 상태 — `GET /api/mobile/me/solo-rank`(Flutter `ApiConfig.soloRankUrl`).
 *
 * **로그인 필수다**(실측 2026-11-24, 무인증 401). 사용자마다 달라 호출부가
 * `cache: 'no-store'` 를 준다. `now` 는 경과 시간·"몇 분 전" 을 굳히는 기준이다.
 */
export function fetchMySoloRank(
  now: Date,
  options: RequestOptions = {},
): Promise<Result<SoloRankSnapshot>> {
  return getJson(`${API_BASE_URL}/mobile/me/solo-rank`, (j) => toSoloRankSnapshot(j, now), options);
}

/** 내 구독 선수 — `GET /api/mobile/me/player-subscriptions`. 로그인 필수(무인증 401). */
export function fetchMyPlayerSubscriptions(
  options: RequestOptions = {},
): Promise<Result<PlayerSubscription[]>> {
  return getJson(`${API_BASE_URL}/mobile/me/player-subscriptions`, toPlayerSubscriptions, options);
}
