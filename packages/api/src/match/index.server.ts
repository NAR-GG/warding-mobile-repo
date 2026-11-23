import { API_BASE_URL, getJson, type RequestOptions, type Result } from '../client';
import { isObject } from '../json';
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
 * **`utcOffset` 은 일부러 KST(+540분)로 고정한다 — 네이티브와 다른 점이다.**
 * 네이티브는 기기 시간대를 넘겨 서버가 `scheduledTime`·`date` 를 그 시간대로 돌려
 * 주지만, SSR 은 브라우저 시간대를 모르고(서버는 UTC) 공유 캐시 키에 시간대를 섞고
 * 싶지도 않다. 이 앱의 사용자는 한국이라 고정한다. **해외 사용자는 경기 시각이
 * 한국 시각으로 보이고, 자정 근처 경기는 날짜 칸도 한국 기준이다.** 바꾸려면 브리지로
 * 기기 오프셋을 받아 쿼리로 넘겨야 한다.
 */
export const UTC_OFFSET_MINUTES = 540;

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
  { month, leagues, teamIds = [] }: { month: string; leagues: readonly string[]; teamIds?: readonly number[] },
  options: RequestOptions = {},
): Promise<Result<MatchCalendarDay[]>> {
  const url =
    `${base}/schedules/calendar?month=${month}${repeated('league', leagues)}` +
    `${repeated('teamId', teamIds)}&utcOffset=${UTC_OFFSET_MINUTES}`;
  return getJson(url, asObject('calendar', toCalendarDays), options);
}

/** 하루치 경기. `date` 는 `YYYY-MM-DD`. */
export function fetchSchedulesByDate(
  { date, leagues, teamIds = [] }: { date: string; leagues: readonly string[]; teamIds?: readonly number[] },
  options: RequestOptions = {},
): Promise<Result<ScheduleMatch[]>> {
  const url =
    `${base}/schedules?date=${date}${repeated('league', leagues)}` +
    `${repeated('teamId', teamIds)}&utcOffset=${UTC_OFFSET_MINUTES}`;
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
  return getJson(`${base}/matches?${q}&utcOffset=${UTC_OFFSET_MINUTES}`, asObject('matches', toMatchPage), options);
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
