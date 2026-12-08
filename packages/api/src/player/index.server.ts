import {
  API_BASE_URL,
  deleteJson,
  deleteJsonBody,
  getJson,
  postJson,
  putJson,
  type RequestOptions,
  type Result,
} from '../client';
import { ok } from '../failure';
import { isObject, numOr } from '../json';
import {
  toPlayerCheerMessagePage,
  toPlayerCheerSummary,
  toPlayerDetail,
  toPlayerSchedule,
  toPlayerSoloRank,
  toPlayerWiki,
  toPlayerWikiRevisionDetail,
  toPlayerWikiRevisionPage,
  toPlayerWorlds,
  toPlayerRatingReviewPage,
  toPlayerRatings,
  toPlayerWorldsReviewPage,
} from './mappers';
import type {
  PlayerCheerMessagePage,
  PlayerCheerSummary,
  PlayerDetail,
  PlayerSchedule,
  PlayerSoloRank,
  PlayerWiki,
  PlayerWikiRevisionDetail,
  PlayerWikiRevisionPage,
  PlayerWorlds,
  PlayerRatingReviewPage,
  PlayerRatings,
  PlayerWorldsReviewPage,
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

/** 솔랭 탭. */
export function fetchPlayerSoloRank(
  playerId: number,
  options: RequestOptions = {},
): Promise<Result<PlayerSoloRank>> {
  return getJson(`${base(playerId)}/solo-rank`, object('solo-rank', toPlayerSoloRank), options);
}

/** 월즈 탭(전적·세트별 기록). 기록 탭 "경기" 칩이 쓴다. 비회원도 부를 수 있다. */
export function fetchPlayerWorlds(
  playerId: number,
  options: RequestOptions = {},
): Promise<Result<PlayerWorlds>> {
  return getJson(`${base(playerId)}/worlds`, object('worlds', toPlayerWorlds), options);
}

/** 월즈 한줄평 전체 보기(최신순). `page` 는 0부터, `size` 1~50. 비회원도 부를 수 있다. */
export function fetchPlayerWorldsReviews(
  playerId: number,
  query: { page?: number; size?: number } = {},
  options: RequestOptions = {},
): Promise<Result<PlayerWorldsReviewPage>> {
  const q = new URLSearchParams();
  if (query.page !== undefined) q.set('page', String(query.page));
  if (query.size !== undefined) q.set('size', String(query.size));
  const qs = q.toString();
  return getJson(
    `${base(playerId)}/worlds/reviews${qs === '' ? '' : `?${qs}`}`,
    object('worlds-reviews', toPlayerWorldsReviewPage),
    options,
  );
}

/** 선수 전체 평점(리그·시즌 구분 없음) — 평균·분포·최신 한줄평 3개·한줄평 수. 비회원도 부를 수 있다. */
export function fetchPlayerRatings(playerId: number, options: RequestOptions = {}): Promise<Result<PlayerRatings>> {
  return getJson(`${base(playerId)}/ratings`, object('ratings', toPlayerRatings), options);
}

/** 선수 전체 한줄평(최신순). `page` 는 0부터. 비회원도 부를 수 있다. */
export function fetchPlayerRatingReviews(
  playerId: number,
  query: { page?: number; size?: number } = {},
  options: RequestOptions = {},
): Promise<Result<PlayerRatingReviewPage>> {
  const q = new URLSearchParams();
  if (query.page !== undefined) q.set('page', String(query.page));
  if (query.size !== undefined) q.set('size', String(query.size));
  const qs = q.toString();
  return getJson(
    `${base(playerId)}/ratings/reviews${qs === '' ? '' : `?${qs}`}`,
    object('ratings-reviews', toPlayerRatingReviewPage),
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


// ── 선수 페이지 팬 기능(응원·일정·위키) ─────────────────────────────────────
// 2026-12-08 배포. 읽기는 비회원도 열려 있다(실측: 선수 339, 전부 200). 로그인하면 `mine`·`likedByMe`·`me`
// 가 채워지므로 토큰이 있으면 호출부가 `no-store` 를 준다. **쓰기 요청 형태는 스펙만 보고 만들었고 실서버로
// 확인하지 못했다**(운영 데이터를 만들 수 있어 호출하지 않았다) — e2e 목이 본문을 단언한다.

const objectOnly = object;

/** 이번 주 응원 합계·랭킹 상위 3명·내 순위. */
export function fetchPlayerCheers(
  playerId: number,
  options: RequestOptions = {},
): Promise<Result<PlayerCheerSummary>> {
  return getJson(`${base(playerId)}/cheers`, objectOnly('cheers', toPlayerCheerSummary), options);
}

/**
 * 상시 응원. `POST .../cheers {count}`(1~30, 연타는 모아서) — 갱신된 합계를 돌려준다. 솔랭 판 응원과
 * 같은 속도 제한이라 **429 가 올 수 있다**(`failure.statusCode`). 로그인 필수.
 */
export function sendPlayerAlwaysCheer(
  playerId: number,
  count: number,
  options: RequestOptions = {},
): Promise<Result<PlayerCheerSummary>> {
  return postJson(`${base(playerId)}/cheers`, objectOnly('cheers', toPlayerCheerSummary), {
    ...options,
    body: { count },
  });
}

/** 응원 한마디 목록(최신순). `size` 1~50, 다음 페이지는 `nextCursor` 를 `cursor` 로. */
export function fetchPlayerCheerMessages(
  playerId: number,
  query: { cursor?: number | null; size?: number } = {},
  options: RequestOptions = {},
): Promise<Result<PlayerCheerMessagePage>> {
  const q = new URLSearchParams();
  if (query.size !== undefined) q.set('size', String(query.size));
  if (query.cursor !== undefined && query.cursor !== null) q.set('cursor', String(query.cursor));
  const qs = q.toString();
  return getJson(
    `${base(playerId)}/cheer-messages${qs === '' ? '' : `?${qs}`}`,
    objectOnly('cheer-messages', toPlayerCheerMessagePage),
    options,
  );
}

/** 응답이 `{<이름>: 숫자}` 한 쌍인 쓰기용 — 스펙이 키 이름을 안 적어 첫 숫자 값을 읽는다. */
function firstNumber(json: unknown): number | null {
  if (!isObject(json)) return null;
  for (const v of Object.values(json)) if (typeof v === 'number' && Number.isFinite(v)) return v;
  return null;
}

/**
 * 응원 한마디 쓰기(1~40자). 만들어진 글의 id 를 돌려준다(없으면 null). 편집 차단 회원은 403
 * `PLAYER_FAN_EDIT_BLOCKED` — `failure.kind` 는 `unauthorized` 로 오므로 `playerFailureCode` 로 가른다.
 */
export function postPlayerCheerMessage(
  playerId: number,
  body: string,
  options: RequestOptions = {},
): Promise<Result<number | null>> {
  return countOrNull(postJson(`${base(playerId)}/cheer-messages`, firstNumber, { ...options, body: { body } }));
}

/** 내 응원 한마디 삭제. */
export function deletePlayerCheerMessage(
  playerId: number,
  messageId: number,
  options: RequestOptions = {},
): Promise<Result<void>> {
  return deleteJson(`${base(playerId)}/cheer-messages/${messageId}`, options);
}

/** 본문이 비어 와도(204) 성공이다 — 좋아요 수를 모르면 null. */
async function countOrNull(p: Promise<Result<number | null>>): Promise<Result<number | null>> {
  const r = await p;
  return !r.ok && r.failure.kind === 'noData' ? ok(null) : r;
}

/** 좋아요(멱등) — 바뀐 좋아요 수를 돌려준다(없으면 null). */
export function likePlayerCheerMessage(
  playerId: number,
  messageId: number,
  options: RequestOptions = {},
): Promise<Result<number | null>> {
  return countOrNull(putJson(`${base(playerId)}/cheer-messages/${messageId}/like`, firstNumber, options));
}

/** 좋아요 취소(멱등). 응답은 [likePlayerCheerMessage] 와 같다. */
export function unlikePlayerCheerMessage(
  playerId: number,
  messageId: number,
  options: RequestOptions = {},
): Promise<Result<number | null>> {
  return countOrNull(deleteJsonBody(`${base(playerId)}/cheer-messages/${messageId}/like`, firstNumber, options));
}

/** 일정 탭 — 소속 팀 공식 경기 + 승인된 팬 일정 + (로그인이면) 내가 제보한 검토 중 일정. `from`·`to` 는 KST 날짜. */
export function fetchPlayerSchedule(
  playerId: number,
  range: { from?: string; to?: string } = {},
  options: RequestOptions = {},
): Promise<Result<PlayerSchedule>> {
  const q = new URLSearchParams();
  if (range.from) q.set('from', range.from);
  if (range.to) q.set('to', range.to);
  const qs = q.toString();
  return getJson(
    `${base(playerId)}/schedule${qs === '' ? '' : `?${qs}`}`,
    objectOnly('schedule', toPlayerSchedule),
    options,
  );
}

/** 서버가 받는 일정 제보 종류. */
export type PlayerScheduleReportCategory = 'BROADCAST' | 'FANMEET' | 'FAN_SUPPORT' | 'COLLAB' | 'INTERVIEW';

/**
 * 일정 제보. 날짜(`YYYY-MM-DD`)·제목·출처 링크 필수, 시간(`HH:mm`)·장소 선택. 운영 승인 전에는 제보한
 * 본인에게만 보인다. **`time` 을 `"HH:mm"` 문자열로 보낸다** — 스펙은 `LocalTime` 객체로 적었지만 Jackson 은
 * 문자열을 받는다(실서버로 확인하지 못했다. 400 이 오면 이 형태부터 의심한다).
 */
export function reportPlayerSchedule(
  playerId: number,
  report: {
    category: PlayerScheduleReportCategory;
    title: string;
    date: string;
    time: string | null;
    place: string | null;
    sourceUrl: string;
  },
  options: RequestOptions = {},
): Promise<Result<void>> {
  return emptyOk(
    postJson(`${base(playerId)}/schedule-reports`, () => undefined, {
      ...options,
      body: {
        category: report.category,
        title: report.title,
        date: report.date,
        ...(report.time ? { time: report.time } : {}),
        ...(report.place ? { place: report.place } : {}),
        sourceUrl: report.sourceUrl,
      },
    }),
  );
}

/** 위키 탭 — 잠긴 기본 정보·검토 중인 수정 항목·팬 위키 본문(`version`)·이력 수·편집 차단 여부. */
export function fetchPlayerWiki(
  playerId: number,
  options: RequestOptions = {},
): Promise<Result<PlayerWiki>> {
  return getJson(`${base(playerId)}/wiki`, objectOnly('wiki', toPlayerWiki), options);
}

/** 저장 요청의 섹션. 새 섹션·문단은 `id` 를 null 로 보낸다. */
export type PlayerWikiSaveSection = {
  id: string | null;
  title: string;
  paragraphs: { id: string | null; text: string }[];
};

/**
 * 팬 위키 저장 — 편집 화면의 **섹션 전체**를 보낸다. `baseVersion` 은 조회 때 받은 `version` 이고, 그 사이
 * 누가 저장했으면 409 `PLAYER_WIKI_CONFLICT`. 빠진 문단·자유 섹션은 삭제 검토 중으로 남는다. 기본 섹션이
 * 빠지면 400, 편집 차단 회원은 403 `PLAYER_FAN_EDIT_BLOCKED`. 성공하면 저장 뒤의 위키를 돌려준다.
 */
export function savePlayerWiki(
  playerId: number,
  save: { baseVersion: number; summary: string; sections: PlayerWikiSaveSection[] },
  options: RequestOptions = {},
): Promise<Result<PlayerWiki>> {
  return putJson(`${base(playerId)}/wiki`, objectOnly('wiki', toPlayerWiki), { ...options, body: save });
}

/** 잠긴 기본 정보 수정 신청의 항목 — 서버 원문. */
export type PlayerInfoField = 'REAL_NAME' | 'BIRTH_DATE' | 'NATIONALITY' | 'BIRTHPLACE' | 'TEAM';

/** 기본 정보 수정 신청. 근거 링크(http/https) 필수. 같은 항목이 검토 중이면 409 `PLAYER_INFO_REQUEST_PENDING`. */
export function requestPlayerInfoChange(
  playerId: number,
  request: { field: PlayerInfoField; proposedValue: string; evidenceUrl: string; memo: string | null },
  options: RequestOptions = {},
): Promise<Result<void>> {
  return emptyOk(
    postJson(`${base(playerId)}/info-requests`, () => undefined, {
      ...options,
      body: {
        field: request.field,
        proposedValue: request.proposedValue,
        evidenceUrl: request.evidenceUrl,
        ...(request.memo ? { memo: request.memo } : {}),
      },
    }),
  );
}

/** 위키 수정 이력(최신순). */
export function fetchPlayerWikiRevisions(
  playerId: number,
  query: { cursor?: number | null; size?: number } = {},
  options: RequestOptions = {},
): Promise<Result<PlayerWikiRevisionPage>> {
  const q = new URLSearchParams();
  if (query.size !== undefined) q.set('size', String(query.size));
  if (query.cursor !== undefined && query.cursor !== null) q.set('cursor', String(query.cursor));
  const qs = q.toString();
  return getJson(
    `${base(playerId)}/wiki/revisions${qs === '' ? '' : `?${qs}`}`,
    objectOnly('wiki-revisions', toPlayerWikiRevisionPage),
    options,
  );
}

/** 위키 수정 이력 상세 — 그 수정 직전·직후의 전체 본문. */
export function fetchPlayerWikiRevision(
  playerId: number,
  revisionId: number,
  options: RequestOptions = {},
): Promise<Result<PlayerWikiRevisionDetail>> {
  return getJson(
    `${base(playerId)}/wiki/revisions/${revisionId}`,
    objectOnly('wiki-revision', toPlayerWikiRevisionDetail),
    options,
  );
}
