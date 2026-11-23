import { type Json, boolOr, isObject, list, num, numOr, str, strOr } from '../json';
import type {
  CalendarMatchBrief,
  FilterLeague,
  FilterTeam,
  MatchCalendarDay,
  MatchPage,
  MatchSet,
  MatchTeam,
  ScheduleFilterOptions,
  ScheduleMatch,
  StreamLink,
} from './types';

/** `YYYY-MM-DD` 로 시작하는 문자열에서 날짜만 꺼낸다. 아니면 null. */
export function dateOnly(v: unknown): string | null {
  const s = str(v);
  if (s === null) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  return m === null ? null : `${m[1]}-${m[2]}-${m[3]}`;
}

function team(raw: unknown): MatchTeam {
  const j = isObject(raw) ? raw : {};
  return {
    teamName: strOr(j.teamName, ''),
    teamCode: strOr(j.teamCode, ''),
    teamImageUrl: strOr(j.teamImageUrl, ''),
    score: numOr(j.score, 0),
  };
}

function streamLink(j: Json): StreamLink {
  return {
    provider: strOr(j.provider, ''),
    label: strOr(j.label, ''),
    description: strOr(j.description, ''),
    url: strOr(j.url, ''),
  };
}

/**
 * 세트 목록 — Dart 와 똑같이 `sets` 만 읽는다.
 *
 * 실제 응답(실측 2026-11-24)에는 `sets` 가 없고 `games[{gameOrder, vodUrl}]` 가 온다.
 * 네이티브 `ScheduleMatch.sets` 는 그래서 실전에서 **항상 빈 목록**이다. `games`
 * 로 채우면 `sets.length`(진행 중 세트 번호의 입력)가 네이티브와 달라져서 채우지
 * 않는다. 다시보기 링크는 어느 화면도 이 필드에서 읽지 않는다(상세는 자체 API).
 */
function sets(j: Json): MatchSet[] {
  return list(j.sets, (e) => ({ setNumber: numOr(e.setNumber, 0), vodUrl: str(e.vodUrl) }));
}

export function toScheduleMatch(j: Json): ScheduleMatch {
  return {
    matchId: strOr(j.matchId, ''),
    date: dateOnly(j.date),
    scheduledTime: strOr(j.scheduledTime, ''),
    leagueInfo: strOr(j.leagueInfo ?? j.leagueName, ''),
    matchTitle: strOr(j.matchTitle, ''),
    matchStatus: strOr(j.matchStatus, ''),
    isSynced: boolOr(j.isSynced, false),
    // Dart 는 `teamA ?? blueTeam` 이 없으면 캐스팅이 터진다. 웹은 빈 팀으로 그린다.
    teamA: team(j.teamA ?? j.blueTeam),
    teamB: team(j.teamB ?? j.redTeam),
    liveStreamUrl: str(j.liveStreamUrl),
    streamLinks: list(j.streamLinks, streamLink),
    sets: sets(j),
    bestOf: num(j.bestOf),
  };
}

function brief(j: Json): CalendarMatchBrief {
  return {
    matchId: strOr(j.matchId, ''),
    blueTeamCode: strOr(j.blueTeamCode, ''),
    redTeamCode: strOr(j.redTeamCode, ''),
    blueTeamName: strOr(j.blueTeamName, ''),
    redTeamName: strOr(j.redTeamName, ''),
    displayText: strOr(j.displayText, ''),
  };
}

/** `GET /mobile/schedules/calendar` 의 `dates`. 날짜가 깨진 항목은 버린다. */
export function toCalendarDays(json: Json): MatchCalendarDay[] {
  const out: MatchCalendarDay[] = [];
  for (const e of list(json.dates, (x) => x)) {
    const date = dateOnly(e.date);
    if (date === null) continue;
    out.push({ date, matchCount: numOr(e.matchCount, 0), matches: list(e.matches, brief) });
  }
  return out;
}

/** `GET /mobile/schedules` 의 `matches`. */
export function toScheduleMatches(json: Json): ScheduleMatch[] {
  return list(json.matches, toScheduleMatch);
}

export function toMatchPage(json: Json): MatchPage {
  return {
    matches: list(json.matches, toScheduleMatch),
    nextCursor: str(json.nextCursor),
    hasNext: boolOr(json.hasNext, false),
    prevCursor: str(json.prevCursor),
    hasPrev: boolOr(json.hasPrev, false),
  };
}

function filterLeague(j: Json): FilterLeague {
  const icon = str(j.iconUrl);
  return {
    code: strOr(j.code, ''),
    name: strOr(j.name, ''),
    standings: typeof j.standings === 'boolean' ? j.standings : null,
    alarm: typeof j.alarm === 'boolean' ? j.alarm : null,
    iconUrl: icon === null || icon === '' ? null : icon,
  };
}

function filterTeam(j: Json): FilterTeam {
  return {
    teamId: numOr(j.teamId, 0),
    teamName: strOr(j.teamName, ''),
    teamCode: strOr(j.teamCode, ''),
    teamImageUrl: strOr(j.teamImageUrl, ''),
  };
}

export function toFilterOptions(j: Json): ScheduleFilterOptions {
  const years = new Set<number>();
  for (const e of list(j.seasons, (x) => x)) {
    const y = num(e.year);
    if (y !== null) years.add(y);
  }
  return {
    defaultLeague: strOr(j.defaultLeague, ''),
    leagues: list(j.leagues, filterLeague),
    teams: list(j.teams, filterTeam),
    seasonYears: [...years].sort((a, b) => a - b),
  };
}
