/**
 * 경기 일정 도메인 타입.
 *
 * Flutter `features/schedule/domain/*`(`ScheduleMatch`·`MatchCalendarDay`·
 * `ScheduleFilterOptions`·`MatchPage`)의 널 판단을 복제한다. **날짜는 문자열
 * `YYYY-MM-DD` 다** — Dart 는 `DateTime(y, m, d)` 로 시각을 버리는데, 웹은 서버와
 * 브라우저의 시간대가 달라 `Date` 로 들면 하루씩 어긋난다.
 */

export type MatchTeam = {
  teamName: string;
  teamCode: string;
  teamImageUrl: string;
  score: number;
};

export type StreamLink = {
  provider: string;
  label: string;
  description: string;
  url: string;
};

/** 세트(게임) 하나. 다시보기 링크가 있으면 `vodUrl` 이다. */
export type MatchSet = { setNumber: number; vodUrl: string | null };

export type ScheduleMatch = {
  matchId: string;
  /** `YYYY-MM-DD`. 없으면 null. */
  date: string | null;
  /** 시작 시각 `HH:mm`(서버가 사용자 시간대로 준다 — `utcOffset` 을 넘긴다). */
  scheduledTime: string;
  leagueInfo: string;
  matchTitle: string;
  matchStatus: string;
  isSynced: boolean;
  teamA: MatchTeam;
  teamB: MatchTeam;
  liveStreamUrl: string | null;
  streamLinks: StreamLink[];
  sets: MatchSet[];
  bestOf: number | null;
};

export type CalendarMatchBrief = {
  matchId: string;
  blueTeamCode: string;
  redTeamCode: string;
  blueTeamName: string;
  redTeamName: string;
  displayText: string;
};

export type MatchCalendarDay = {
  /** `YYYY-MM-DD` */
  date: string;
  matchCount: number;
  matches: CalendarMatchBrief[];
};

export type MatchPage = {
  matches: ScheduleMatch[];
  nextCursor: string | null;
  hasNext: boolean;
  prevCursor: string | null;
  hasPrev: boolean;
};

export type FilterLeague = {
  code: string;
  name: string;
  standings: boolean | null;
  alarm: boolean | null;
  iconUrl: string | null;
};

export type FilterTeam = {
  teamId: number;
  teamName: string;
  teamCode: string;
  teamImageUrl: string;
};

export type ScheduleFilterOptions = {
  defaultLeague: string;
  leagues: FilterLeague[];
  teams: FilterTeam[];
  /** 오름차순·중복 없음. */
  seasonYears: number[];
};
