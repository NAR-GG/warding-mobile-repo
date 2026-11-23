import { API_BASE_URL, getJson, type RequestOptions, type Result } from '../client';
import { isObject } from '../json';
import {
  toPlayerDetail,
  toPlayerReviewPage,
  toPlayerSoloRank,
  toPlayerWorlds,
} from './mappers';
import type {
  PlayerDetail,
  PlayerReviewPage,
  PlayerSoloRank,
  PlayerWorlds,
} from './types';

/**
 * 선수 페이지 API 4종 — Flutter `ApiConfig.playerUrl` 외와 같다.
 *
 * **비회원 조회가 열려 있다**(실측 2026-11-23, 세 엔드포인트 모두 HTTP 200).
 * 다만 로그인하면 `subscribed`·`cheerMine` 이 채워지므로 **토큰이 있으면
 * 호출부가 `cache: 'no-store'` 를 준다**(공유 캐시에 담으면 남의 구독 상태가
 * 보인다). **없는 선수는 404** 이고 `failure.statusCode === 404` 로 가른다
 * (Dart `PlayerNotFound`).
 */
const base = (id: number) => `${API_BASE_URL}/mobile/players/${id}`;

function object<T>(name: string, map: (j: Record<string, unknown>) => T) {
  return (json: unknown): T => {
    if (!isObject(json)) throw new TypeError(`${name}: 객체가 아니다`);
    return map(json);
  };
}

/** 상세(프로필·실시간·마지막 솔랭·다음 경기·지표). 실시간 폴링도 이걸 다시 부른다. */
export function fetchPlayerDetail(
  playerId: number,
  options: RequestOptions = {},
): Promise<Result<PlayerDetail>> {
  return getJson(base(playerId), object('player', toPlayerDetail), options);
}

/** 월즈 탭. */
export function fetchPlayerWorlds(
  playerId: number,
  options: RequestOptions = {},
): Promise<Result<PlayerWorlds>> {
  return getJson(`${base(playerId)}/worlds`, object('worlds', toPlayerWorlds), options);
}

/** 솔랭 탭. */
export function fetchPlayerSoloRank(
  playerId: number,
  options: RequestOptions = {},
): Promise<Result<PlayerSoloRank>> {
  return getJson(`${base(playerId)}/solo-rank`, object('solo-rank', toPlayerSoloRank), options);
}

/** 월즈 한줄평 페이지(스크롤로 이어 받는다). */
export function fetchPlayerWorldsReviews(
  playerId: number,
  { page = 0, size = 20 }: { page?: number; size?: number } = {},
  options: RequestOptions = {},
): Promise<Result<PlayerReviewPage>> {
  return getJson(
    `${base(playerId)}/worlds/reviews?page=${page}&size=${size}`,
    object('worlds/reviews', toPlayerReviewPage),
    options,
  );
}
