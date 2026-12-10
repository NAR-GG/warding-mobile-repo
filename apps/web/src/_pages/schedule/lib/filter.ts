// 일정 화면의 필터(리그·팀·시즌·정렬). 순수 함수만 둔다 — URL 쿼리와 기기 저장값 사이를
// 오가는 규칙이 여기 모여 있어야 SSR·클라이언트가 같은 결과를 낸다.

/** 0 최근순(내림차순) · 1 오래된 순(기본) · 2 오늘 이후. 네이티브 `_sortOrderIndex` 와 같다. */
export type Sort = 0 | 1 | 2;

export type ScheduleFilter = {
  /** 리그 코드. 전체는 `ALL`. */
  league: string;
  /** 팀 이름(네이티브가 `teamName` 으로 거른다). 비면 전체. */
  teams: string[];
  /** 시즌 연도. */
  season: number;
  sort: Sort;
};

export const ALL_LEAGUES = 'ALL';
export const DEFAULT_SORT: Sort = 1;
const MAX_TEAMS = 30;

type LeagueOption = { code: string; name: string };

export type FilterSearch = {
  league?: string;
  season?: string;
  sort?: string;
  team?: string | string[];
};

/** URL 에 필터 파라미터가 하나라도 있는가 — 없으면 처음 들어온 것이라 저장값을 되살린다. */
export const hasFilterParams = (sp: FilterSearch) =>
  sp.league !== undefined || sp.season !== undefined || sp.sort !== undefined || sp.team !== undefined;

const toSort = (v: unknown): Sort => (v === '0' || v === 0 ? 0 : v === '2' || v === 2 ? 2 : DEFAULT_SORT);

/**
 * 기본으로 보여 줄 시즌 — 서버가 준 시즌 중 **올해 이하에서 가장 최근**. 못 받았으면 올해.
 * 백엔드가 12월부터 다음 해 시즌을 목록에 미리 넣는다(2026-12-08 — 2027 일정이 아직 없어 경기 목록이 비어 있다).
 * 최댓값을 기본으로 쓰면 그 빈 시즌이 기본 화면이 되므로 미래 시즌은 사용자가 직접 고를 때만 보인다.
 * 올해 이하가 하나도 없으면(전부 미래) 가장 가까운 것을 쓴다.
 */
export const latestSeason = (years: readonly number[], thisYear: number) => {
  if (years.length === 0) return thisYear;
  const current = years.filter((y) => y <= thisYear);
  return current.length > 0 ? Math.max(...current) : Math.min(...years);
};

/** 검증을 거친 필터. 모르는 리그는 전체로, 목록에 없는 시즌은 최근 시즌으로 되돌린다. */
export function resolveFilter(
  raw: { league?: unknown; season?: unknown; sort?: unknown; teams?: unknown },
  opts: { leagues: readonly LeagueOption[]; seasonYears: readonly number[]; thisYear: number },
): ScheduleFilter {
  const league =
    typeof raw.league === 'string' && opts.leagues.some((l) => l.code === raw.league)
      ? raw.league
      : ALL_LEAGUES;
  const latest = latestSeason(opts.seasonYears, opts.thisYear);
  const n = Number(raw.season);
  const season =
    Number.isInteger(n) && (opts.seasonYears.length === 0 ? n === latest : opts.seasonYears.includes(n))
      ? n
      : latest;
  const teams =
    league === ALL_LEAGUES || !Array.isArray(raw.teams)
      ? []
      : // 네이티브는 '전체' 를 팀 이름 자리에 가상 항목으로 저장한다 — 팀이 아니다.
        [
          ...new Set(
            raw.teams.filter((t): t is string => typeof t === 'string' && t.trim() !== '' && t !== '전체'),
          ),
        ].slice(0, MAX_TEAMS);
  return { league, teams, season, sort: toSort(raw.sort) };
}

export const filterFromSearch = (sp: FilterSearch, opts: Parameters<typeof resolveFilter>[1]) =>
  resolveFilter(
    {
      league: sp.league,
      season: sp.season,
      sort: sp.sort,
      teams: sp.team === undefined ? [] : Array.isArray(sp.team) ? sp.team : [sp.team],
    },
    opts,
  );

/**
 * 시즌은 캘린더가 보는 달의 연도를 따른다(롤 시즌 = 연도). 스크롤·스와이프가 필터를 몰래 바꾸지 않고도
 * "2026.12 인데 2027 시즌" 처럼 달과 시즌이 어긋나 목록이 비는 일이 없게 한다. 그 연도 시즌이 없으면 그대로 둔다.
 */
export function alignSeason(f: ScheduleFilter, month: string, seasonYears: readonly number[]): ScheduleFilter {
  const year = Number(month.slice(0, 4));
  return year === f.season || !seasonYears.includes(year) ? f : { ...f, season: year };
}

/** 필터를 쿼리 문자열 조각으로(`&` 로 시작하지 않는다). 항상 전부 싣는다. */
export function filterQuery(f: ScheduleFilter): string {
  const q = new URLSearchParams();
  q.set('league', f.league);
  q.set('season', String(f.season));
  q.set('sort', String(f.sort));
  for (const t of f.teams) q.append('team', t);
  return q.toString();
}

export const sameFilter = (a: ScheduleFilter, b: ScheduleFilter) =>
  a.league === b.league &&
  a.season === b.season &&
  a.sort === b.sort &&
  a.teams.length === b.teams.length &&
  a.teams.every((t, i) => t === b.teams[i]);

/**
 * 네이티브가 `match_list_filter` 에 저장하는 형식: `{season: '2026', league: '<이름>',
 * teams: [이름], sortOrder: 0~2}`. 리그는 코드가 아니라 **이름**(전체는 `'전체'`)이다.
 * 같은 JSON 을 쓰므로 네이티브 화면으로 되돌려도 필터가 이어진다.
 */
export function parseSavedFilter(
  raw: string | null,
  opts: { leagues: readonly LeagueOption[]; seasonYears: readonly number[]; thisYear: number },
): ScheduleFilter | null {
  if (raw === null || raw === '') return null;
  let j: unknown;
  try {
    j = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof j !== 'object' || j === null) return null;
  const o = j as Record<string, unknown>;
  const byName = opts.leagues.find((l) => l.name === o.league);
  return resolveFilter(
    {
      league: byName?.code ?? (o.league === '전체' ? ALL_LEAGUES : undefined),
      season: o.season,
      sort: o.sortOrder,
      teams: o.teams,
    },
    opts,
  );
}

export function serializeFilter(f: ScheduleFilter, leagues: readonly LeagueOption[]): string {
  const name = leagues.find((l) => l.code === f.league)?.name;
  return JSON.stringify({
    season: String(f.season),
    league: f.league === ALL_LEAGUES ? '전체' : (name ?? f.league),
    teams: f.teams,
    sortOrder: f.sort,
  });
}
