import { endpoints } from 'warding-api-contract/endpoints';
import { API_BASE_URL, getJson, type RequestOptions, type Result } from '../client';
import type { ScheduleMatch } from '../match';
import { toMatchChampionPick, toMatchGames, toMatchInfo, toMatchLiveEvents } from './mappers';
import type { MatchChampionPick, MatchGame, MatchLiveEvents } from './types';

/**
 * 경기 상세 API 4종 — Flutter `MatchDetailRepositoryImpl` 과 같다.
 *
 * **전부 비회원 조회가 열려 있고 사용자별 값이 없다**(실측 2026-11-24, HTTP 200).
 * 라이브 세트는 5초마다 바뀌므로 호출부가 `cache: 'no-store'` 를 준다.
 */

/** 단일 경기. */
export function fetchMatchInfo(
  matchId: string,
  options: RequestOptions = {},
): Promise<Result<ScheduleMatch>> {
  return getJson(`${API_BASE_URL}${endpoints.matchById({ matchId })}`, toMatchInfo, options);
}

/** 경기의 세트 목록(+응답에 팀 정보가 있으면 경기 정보). */
export function fetchMatchGames(
  matchId: string,
  options: RequestOptions = {},
): Promise<Result<{ games: MatchGame[]; match: ScheduleMatch | null }>> {
  return getJson(
    `${API_BASE_URL}${endpoints.matchGames({ matchId })}`,
    (json) => toMatchGames(json, matchId),
    options,
  );
}

/** 세트의 챔피언 밴·픽·오브젝트. */
export function fetchChampionPick(
  gameId: string,
  options: RequestOptions = {},
): Promise<Result<MatchChampionPick>> {
  return getJson(
    `${API_BASE_URL}${endpoints.gameChampions({ gameId })}`,
    toMatchChampionPick,
    options,
  );
}

/** 세트의 라이브 이벤트(킬·오브젝트). 최신순이다. */
export function fetchLiveEvents(
  gameId: string,
  options: RequestOptions = {},
): Promise<Result<MatchLiveEvents>> {
  return getJson(
    `${API_BASE_URL}${endpoints.gameEvents({ gameId })}`,
    toMatchLiveEvents,
    options,
  );
}
