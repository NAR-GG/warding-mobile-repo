import {
  fetchMyProfile,
  fetchOnboardingTeams,
  fetchScheduleCalendar,
  fetchScheduleFilters,
} from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';
import { readUtcOffset } from '@/shared/lib/index.server';

import { loadEntry } from '../api/load';
import { alarmLeagueCodes } from '../lib/alarm';
import { isValidDate, isValidMonth, monthOf, todayKst } from '../lib/calendar';
import {
  ALL_LEAGUES,
  alignSeason,
  filterFromSearch,
  filterQuery,
  hasFilterParams,
  resolveFilter,
  type FilterSearch,
} from '../lib/filter';
import { anchorDate } from '../lib/list';

import type { DayChip, MyTeam } from './CalendarGrid';
import { ScheduleStage } from './ScheduleStage';

type Search = FilterSearch & { month?: string; date?: string; sheet?: string };

/**
 * 일정(월 캘린더 + 이어지는 경기 목록) — Flutter `schedule_screen.dart` 의 웹 구현.
 *
 * **비회원 조회가 열려 있어** SSR 로 그린다. 상태는 전부 URL 쿼리(`month`·`date`·`league`·
 * `season`·`sort`·`team`)다. 필터는 기기에 저장돼 SSR 이 모르므로, URL 에 없으면 클라이언트가
 * 저장값을 읽어 URL 로 되살린다([ScheduleStage]).
 *
 * 캘린더와 목록은 **필터가 따로다**(네이티브와 같다). 헤더 필터 버튼은 목록 필터(시즌·리그·
 * 팀·정렬)만 열고, 캘린더 필터는 위젯 딥링크로만 바뀌어 늘 전체 리그다 — 그래서 캘린더는
 * 목록 필터와 무관하게 전체로 조회한다. (웹에는 위젯 딥링크가 없다.)
 */
export async function SchedulePage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const utcOffset = await readUtcOffset();
  const today = todayKst(new Date(), utcOffset);
  const thisYear = Number(today.slice(0, 4));
  const month = isValidMonth(sp.month) ? sp.month : monthOf(today);

  // 리그·시즌 목록은 어느 리그로 물어도 같다(팀만 리그별이다).
  const base = await fetchScheduleFilters('LCK', { revalidate: 3600 });
  const serverLeagues = base.ok ? base.value.leagues : [];
  const leagues = (
    serverLeagues.some((l) => l.code === ALL_LEAGUES)
      ? serverLeagues
      : [{ code: ALL_LEAGUES, name: '전체', standings: null, alarm: null, iconUrl: null }, ...serverLeagues]
  ).map((l) => ({ ...l, name: l.name || l.code }));
  const seasonYears = base.ok ? base.value.seasonYears : [];

  const opts = { leagues, seasonYears, thisYear };
  const defaults = resolveFilter({}, opts);
  // 시즌은 보는 달의 연도를 따른다 — 캘린더로 해를 넘기면 목록도 그 해 시즌이 된다.
  const filter = alignSeason(filterFromSearch(sp, opts), month, seasonYears);

  // 팀 목록은 고른 리그의 것. LCK 면 방금 받은 것을 재사용한다.
  const teamsRes =
    filter.league === ALL_LEAGUES
      ? null
      : filter.league === 'LCK' && base.ok
        ? base
        : await fetchScheduleFilters(filter.league, { revalidate: 3600 });
  const teams = teamsRes !== null && teamsRes.ok ? teamsRes.value.teams : [];

  const calendar = await fetchScheduleCalendar(
    { month, leagues: [ALL_LEAGUES], teamIds: [], utcOffset },
    { revalidate: 60 },
  );
  const chips: Record<string, DayChip[]> = {};
  if (calendar.ok) {
    for (const d of calendar.value) {
      chips[d.date] = d.matches.map((m) => ({ blue: m.blueTeamCode, red: m.redTeamCode }));
    }
  }

  const selected = isValidDate(sp.date) && monthOf(sp.date) === month ? sp.date : null;
  const anchor = anchorDate({ date: selected, month, today });
  const leagueName =
    filter.league === ALL_LEAGUES ? null : (leagues.find((l) => l.code === filter.league)?.name ?? null);

  const entry = await loadEntry({ filter, anchor, today, leagueName, utcOffset });
  const token = await readAuthToken();
  const loggedIn = token !== null;
  const myTeam = await loadMyTeam(token);

  return (
    <ScheduleStage
      // URL 이 바뀌면 목록 상태를 새로 쌓는다(이전 응답이 늦게 와 섞이는 경합을 막는다).
      key={`${month}|${anchor}|${filterQuery(filter)}`}
      month={month}
      selected={selected}
      today={today}
      anchor={anchor}
      filter={filter}
      defaults={defaults}
      explicit={hasFilterParams(sp)}
      openFilter={sp.sheet === 'filter'}
      leagues={leagues.map((l) => ({ code: l.code, name: l.name }))}
      leagueName={leagueName}
      teams={teams}
      seasonYears={seasonYears}
      alarmCodes={[...alarmLeagueCodes(leagues)]}
      chips={chips}
      initial={entry.ok ? entry.chunk : null}
      loggedIn={loggedIn}
      myTeam={myTeam}
    />
  );
}

/** 내 팀(응원팀) — 캘린더 칸 로고·목록 행 강조용. 실패하면 없는 것으로 그린다. */
async function loadMyTeam(token: string | null): Promise<MyTeam | null> {
  if (token === null) return null;
  const [profile, teams] = await Promise.all([
    fetchMyProfile({ token, cache: 'no-store' }),
    fetchOnboardingTeams({ revalidate: 3600 }),
  ]);
  if (!profile.ok || !teams.ok || profile.value.favoriteTeamId === null) return null;
  const team = teams.value.find((t) => t.id === profile.value.favoriteTeamId);
  return team === undefined ? null : { code: team.code, imageUrl: team.imageUrl };
}
