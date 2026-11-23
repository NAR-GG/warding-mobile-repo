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
import { isObject, numOr } from '../json';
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

/** 본문을 안 읽는 쓰기용 — 본문 없는 성공(204·빈 본문)을 성공으로 되돌린다. */
async function emptyOk<T>(p: Promise<Result<T>>): Promise<Result<void>> {
  const r = await p;
  if (r.ok) return ok(undefined);
  return r.failure.kind === 'noData' ? ok(undefined) : r;
}

const subscriptions = `${API_BASE_URL}/mobile/me/player-subscriptions`;

/**
 * 선수 구독. `POST /api/mobile/me/player-subscriptions {playerId}` — 응답은 구독 정보인데
 * 웹은 안 읽는다(상세를 다시 받는다). **로그인 필수.**
 *
 * **쓰기 요청 형태는 실서버로 확인하지 못했다** — Dart 본문을 그대로 따랐다.
 */
export function subscribePlayer(
  playerId: number,
  options: RequestOptions = {},
): Promise<Result<void>> {
  return emptyOk(postJson(subscriptions, () => undefined, { ...options, body: { playerId } }));
}

/** 선수 구독 해제. `DELETE /api/mobile/me/player-subscriptions/{id}`. */
export function unsubscribePlayer(
  playerId: number,
  options: RequestOptions = {},
): Promise<Result<void>> {
  return deleteJson(`${subscriptions}/${playerId}`, options);
}

/**
 * 솔랭 시작/종료 알림 토글. `PUT .../player-subscriptions/{id}` — 성공은 204 다
 * (Dart 주석). 서버 기본값은 시작 켜짐·종료 꺼짐이다.
 */
export function updatePlayerAlarm(
  playerId: number,
  alarms: { startEnabled: boolean; endEnabled: boolean },
  options: RequestOptions = {},
): Promise<Result<void>> {
  return emptyOk(
    putJson(`${subscriptions}/${playerId}`, () => undefined, { ...options, body: alarms }),
  );
}

/**
 * 솔랭 응원 전송. `POST /api/mobile/solo-rank/players/{id}/cheers {count}` — 서버 합계를
 * 돌려준다. **409(그 선수가 지금 솔랭 중이 아님)·400(count 범위 밖)은 다시 보내도
 * 소용없다** — 호출부가 `failure.statusCode` 로 가른다(Dart `CheerRejected`).
 * 로그인 필수. 요청 형태는 Dart 본문을 따랐고 실서버로 확인하지 못했다.
 */
export function sendPlayerCheer(
  playerId: number,
  count: number,
  options: RequestOptions = {},
): Promise<Result<{ total: number; mine: number }>> {
  return postJson(
    `${API_BASE_URL}/mobile/solo-rank/players/${playerId}/cheers`,
    (json) => {
      if (!isObject(json)) throw new TypeError('cheers: 객체가 아니다');
      return { total: numOr(json.cheerTotal, 0), mine: numOr(json.cheerMine, 0) };
    },
    { ...options, body: { count } },
  );
}
