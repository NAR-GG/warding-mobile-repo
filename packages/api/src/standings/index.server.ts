import { API_BASE_URL, getJson, type RequestOptions, type Result } from '../client';
import { toStandingsResult } from './mappers';
import type { StandingsResult } from './types';

/**
 * 리그 순위표. `GET /api/standings?league=`
 *
 * **비회원 조회가 열려 있다**(실측 2026-11-24, HTTP 200) — 사용자별 값이 없어
 * 공유 캐시에 담아도 된다. 호출부가 `revalidate` 를 준다.
 */
export function fetchStandings(
  league: string,
  options: RequestOptions = {},
): Promise<Result<StandingsResult>> {
  return getJson(
    `${API_BASE_URL}/standings?league=${encodeURIComponent(league)}`,
    toStandingsResult,
    options,
  );
}
