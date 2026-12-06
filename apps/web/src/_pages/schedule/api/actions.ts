'use server';

import type { FilterTeam } from 'warding-api';
import {
  fetchScheduleCalendar,
  fetchScheduleFilters,
  fetchSubscribedMatchIds,
} from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';
import { readUtcOffset } from '@/shared/lib/index.server';

import { isValidDate, isValidMonth } from '../lib/calendar';
import { resolveFilter } from '../lib/filter';

import { extendChunk, type ChunkResult, type Direction } from './load';

const LEAGUE_RE = /^[A-Za-z0-9_]{1,40}$/;
const CURSOR_MAX = 400;

const cursorOf = (v: unknown): string | null | undefined =>
  v === null ? null : typeof v === 'string' && v.length > 0 && v.length <= CURSOR_MAX ? v : undefined;

/**
 * 목록을 한 방향으로 이어 받는다(무한 스크롤). 입력은 클라이언트가 보낸 값이라 전부 검증한다 —
 * 시즌·리그가 서버 목록에 있는지는 보지 않는다(모르는 값은 서버 API 가 빈 목록으로 답한다).
 */
export async function loadMoreAction(input: unknown): Promise<ChunkResult> {
  if (typeof input !== 'object' || input === null) return { ok: false };
  const i = input as Record<string, unknown>;
  const dir: Direction | null = i.dir === 'future' || i.dir === 'past' ? i.dir : null;
  const f = i.filter as Record<string, unknown> | undefined;
  const nextCursor = cursorOf(i.nextCursor);
  const prevCursor = cursorOf(i.prevCursor);
  if (
    dir === null ||
    f === undefined ||
    typeof f.league !== 'string' ||
    !LEAGUE_RE.test(f.league) ||
    !isValidDate(i.anchor) ||
    !isValidDate(i.today) ||
    nextCursor === undefined ||
    prevCursor === undefined ||
    (dir === 'future' ? nextCursor === null : prevCursor === null)
  ) {
    return { ok: false };
  }
  const season = Number(f.season);
  if (!Number.isInteger(season) || season < 2000 || season > 2100) return { ok: false };
  const teams = Array.isArray(f.teams)
    ? f.teams.filter((t): t is string => typeof t === 'string' && t.length <= 80).slice(0, 30)
    : [];
  // 리그 코드·정렬은 검증된 값만 쓴다(팀은 전체 리그에서 의미가 없다).
  const filter = resolveFilter(
    { league: f.league, season, sort: String(f.sort), teams },
    { leagues: [{ code: f.league, name: f.league }], seasonYears: [season], thisYear: season },
  );
  return extendChunk(
    {
      filter,
      anchor: i.anchor,
      today: i.today,
      leagueName: typeof i.leagueName === 'string' ? i.leagueName.slice(0, 80) : null,
      // 오프셋은 클라이언트가 보낸 값이 아니라 **쿠키**에서 읽는다(검증된 값만 나온다).
      utcOffset: await readUtcOffset(),
    },
    { dir, nextCursor, prevCursor },
  );
}

/** 필터 시트에서 리그를 바꿀 때 그 리그의 팀 목록. */
export async function loadTeamsAction(
  league: string,
): Promise<{ ok: true; teams: FilterTeam[] } | { ok: false }> {
  if (typeof league !== 'string' || !LEAGUE_RE.test(league)) return { ok: false };
  const r = await fetchScheduleFilters(league, { revalidate: 3600 });
  return r.ok ? { ok: true, teams: r.value.teams } : { ok: false };
}

/**
 * 목록 스크롤을 따라 캘린더가 다른 달로 넘어갈 때 그 달의 날짜별 경기 칩. URL 을 바꾸지 않고
 * (목록을 다시 쌓지 않고) 캘린더만 갱신하려고 따로 둔다. 실패하면 null — 칩 없이 그린다.
 */
export async function loadCalendarChipsAction(
  input: unknown,
): Promise<Record<string, { blue: string; red: string }[]> | null> {
  if (typeof input !== 'object' || input === null) return null;
  const i = input as Record<string, unknown>;
  if (!isValidMonth(i.month) || typeof i.league !== 'string' || !LEAGUE_RE.test(i.league)) return null;
  const teamIds = Array.isArray(i.teamIds)
    ? i.teamIds.filter((n): n is number => Number.isSafeInteger(n) && n > 0).slice(0, 30)
    : [];
  const r = await fetchScheduleCalendar(
    { month: i.month, leagues: [i.league], teamIds, utcOffset: await readUtcOffset() },
    { revalidate: 60 },
  );
  if (!r.ok) return null;
  const chips: Record<string, { blue: string; red: string }[]> = {};
  for (const d of r.value) {
    chips[d.date] = d.matches.map((m) => ({ blue: m.blueTeamCode, red: m.redTeamCode }));
  }
  return chips;
}

/**
 * 구독 중인 경기 id 전부. 카드마다 묻지 않고 목록이 한 번만 받는다(카드 수만큼 같은 요청이
 * 나가는 것을 막는다). 비회원이거나 실패하면 null — 벨은 미구독으로 그린다.
 */
export async function loadAlarmIdsAction(): Promise<string[] | null> {
  const token = await readAuthToken();
  if (token === null) return null;
  const r = await fetchSubscribedMatchIds({ token, cache: 'no-store' });
  return r.ok ? r.value : null;
}
