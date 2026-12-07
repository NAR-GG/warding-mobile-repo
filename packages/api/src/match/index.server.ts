import { API_BASE_URL, getJson, type RequestOptions, type Result } from '../client';
import { isObject } from '../json';
import { DEFAULT_UTC_OFFSET_MINUTES, normalizeUtcOffset } from '../utcOffset';
import { toCalendarDays, toFilterOptions, toMatchPage, toScheduleMatches } from './mappers';
import type {
  MatchCalendarDay,
  MatchPage,
  ScheduleFilterOptions,
  ScheduleMatch,
} from './types';

/**
 * 경기 일정 API 4종 — Flutter `ScheduleRepositoryImpl` 과 같다.
 *
 * **전부 비회원 조회가 열려 있다**(실측 2026-11-24, HTTP 200). 경기 알림 여부 같은
 * 사용자별 값이 응답에 없어 공유 캐시에 담아도 된다 — 호출부가 `revalidate` 를 준다.
 *
 * **`utcOffset`(기기 UTC 오프셋, 분)을 인자로 받는다.** 서버가 그 시간대로 `date`·`scheduledTime` 을
 * 돌려주고 날짜를 묶는다(네이티브 `ApiConfig._utcOffsetParam` 과 같다). 호출부는 네이티브가 쿠키
 * `warding_utc_offset` 로 알려 준 값을 서버에서 읽어 넘긴다(`shared/lib/time`). 생략·이상한 값은 KST(540).
 * 오프셋 하나만 보내므로 서머타임 경계 앞뒤의 과거·미래 경기 시각은 1시간 어긋날 수 있다.
 * **캐시**: Next fetch 캐시 키는 URL 이라 `revalidate` 를 쓰는 `fetchScheduleCalendar` 만 오프셋별로
 * 갈라진다(전 세계 오프셋 약 38종이 상한, 실제로는 한국 540 이 거의 전부). 목록·하루치는 `no-store`.
 */
export const UTC_OFFSET_MINUTES = DEFAULT_UTC_OFFSET_MINUTES;

const base = `${API_BASE_URL}/mobile`;

const repeated = (key: string, values: readonly (string | number)[]) =>
  values.map((v) => `&${key}=${encodeURIComponent(String(v))}`).join('');

const asObject =
  <T>(name: string, map: (j: Record<string, unknown>) => T) =>
  (json: unknown): T => {
    if (!isObject(json)) throw new TypeError(`${name}: 객체가 아니다`);
    return map(json);
  };

/** 월 단위 캘린더. `month` 는 `YYYY-MM`. */
export function fetchScheduleCalendar(
  {
    month,
    leagues,
    teamIds = [],
    utcOffset,
  }: { month: string; leagues: readonly string[]; teamIds?: readonly number[]; utcOffset?: number },
  options: RequestOptions = {},
): Promise<Result<MatchCalendarDay[]>> {
  const url =
    `${base}/schedules/calendar?month=${month}${repeated('league', leagues)}` +
    `${repeated('teamId', teamIds)}&utcOffset=${normalizeUtcOffset(utcOffset)}`;
  return getJson(url, asObject('calendar', toCalendarDays), options);
}

/** 하루치 경기. `date` 는 `YYYY-MM-DD`. */
export function fetchSchedulesByDate(
  {
    date,
    leagues,
    teamIds = [],
    utcOffset,
  }: { date: string; leagues: readonly string[]; teamIds?: readonly number[]; utcOffset?: number },
  options: RequestOptions = {},
): Promise<Result<ScheduleMatch[]>> {
  const url =
    `${base}/schedules?date=${date}${repeated('league', leagues)}` +
    `${repeated('teamId', teamIds)}&utcOffset=${normalizeUtcOffset(utcOffset)}`;
  return getJson(url, asObject('schedules', toScheduleMatches), options);
}

/** 경기 목록 커서 페이지. */
export function fetchMatches(
  {
    league,
    size = 20,
    cursor,
    teamId,
    seasonYear,
    split,
    from,
    around,
    before,
    utcOffset,
  }: {
    league: string;
    size?: number;
    cursor?: string | null;
    teamId?: number | null;
    seasonYear?: number | null;
    split?: string | null;
    from?: string | null;
    around?: string | null;
    before?: string | null;
    utcOffset?: number;
  },
  options: RequestOptions = {},
): Promise<Result<MatchPage>> {
  let q = `league=${encodeURIComponent(league)}&size=${size}`;
  if (cursor) q += `&cursor=${encodeURIComponent(cursor)}`;
  if (teamId) q += `&teamId=${teamId}`;
  if (seasonYear) q += `&seasonYear=${seasonYear}`;
  if (split) q += `&split=${encodeURIComponent(split)}`;
  if (from) q += `&from=${encodeURIComponent(from)}`;
  if (around) q += `&around=${encodeURIComponent(around)}`;
  if (before) q += `&before=${encodeURIComponent(before)}`;
  return getJson(`${base}/matches?${q}&utcOffset=${normalizeUtcOffset(utcOffset)}`, asObject('matches', toMatchPage), options);
}

/** 리그·팀·시즌 필터 선택지. 자주 안 바뀌어 호출부가 길게 캐시한다. */
export function fetchScheduleFilters(
  league = 'LCK',
  options: RequestOptions = {},
): Promise<Result<ScheduleFilterOptions>> {
  return getJson(
    `${base}/schedules/filters?league=${encodeURIComponent(league)}`,
    asObject('filters', toFilterOptions),
    options,
  );
}
