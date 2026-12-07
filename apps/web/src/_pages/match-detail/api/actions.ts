'use server';

import {
  fetchChampionPick,
  fetchGameRatings,
  fetchLiveEvents,
  fetchMatchGames,
  fetchMatchInfo,
} from 'warding-api/server';
import type {
  GameRatings,
  MatchChampionPick,
  MatchGame,
  MatchLiveEvents,
  ScheduleMatch,
} from 'warding-api';

import { readAuthToken } from '@/shared/auth/index.server';

export type SetData = {
  pick: MatchChampionPick | null;
  events: MatchLiveEvents | null;
  ratings: GameRatings | null;
};

const validId = (s: unknown): s is string => typeof s === 'string' && /^[0-9]+$/.test(s);
const NO_STORE = { cache: 'no-store' as const };

/** 한 세트의 세 응답. 실패한 것은 null — 화면은 그 탭만 오류를 보인다(Dart 도 탭별로 잡는다). */
export async function loadSetAction(gameId: string, ended: boolean): Promise<SetData> {
  if (!validId(gameId)) return { pick: null, events: null, ratings: null };
  const token = await readAuthToken();
  const [pick, events, ratings] = await Promise.all([
    fetchChampionPick(gameId, NO_STORE),
    fetchLiveEvents(gameId, NO_STORE),
    // 평점은 끝난 세트만 받는다(네이티브 `ensureRatingsLoaded` 가 ENDED 만 허용한다).
    ended ? fetchGameRatings(gameId, token === null ? NO_STORE : { token, ...NO_STORE }) : null,
  ]);
  return {
    pick: pick.ok ? pick.value : null,
    events: events.ok ? events.value : null,
    ratings: ratings !== null && ratings.ok ? ratings.value : null,
  };
}

/** 라이브 폴링용 — 픽·이벤트만 다시 받는다(평점은 폴링하지 않는다, Dart 와 같다). */
export async function pollSetAction(gameId: string): Promise<Pick<SetData, 'pick' | 'events'>> {
  if (!validId(gameId)) return { pick: null, events: null };
  const [pick, events] = await Promise.all([
    fetchChampionPick(gameId, NO_STORE),
    fetchLiveEvents(gameId, NO_STORE),
  ]);
  return { pick: pick.ok ? pick.value : null, events: events.ok ? events.value : null };
}

/** 경기 정보·세트 목록 새로고침(예정→라이브→종료 전이를 따라간다). */
export async function refreshMatchAction(
  matchId: string,
): Promise<{ match: ScheduleMatch | null; games: MatchGame[] | null }> {
  if (!validId(matchId)) return { match: null, games: null };
  const [m, g] = await Promise.all([fetchMatchInfo(matchId, NO_STORE), fetchMatchGames(matchId, NO_STORE)]);
  return { match: m.ok ? m.value : g.ok ? g.value.match : null, games: g.ok ? g.value.games : null };
}
