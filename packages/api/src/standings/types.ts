/**
 * 순위표 도메인 타입.
 *
 * Flutter `features/standings/domain/standing.dart` 의 널 판단을 복제한다.
 * **리그 코드로 분기하지 않는다** — 표인지 대진인지는 응답(`bracket` 유무)이 정한다.
 */

export type StandingRow = {
  rank: number;
  teamCode: string;
  teamName: string;
  imageUrl: string | null;
  wins: number;
  losses: number;
  setDiff: number;
};

export type StandingGroup = { name: string; rows: StandingRow[] };

/** 스위스 전적 한 줄(같은 전적의 팀 묶음). */
export type BracketSwissRow = {
  record: string;
  teamCodes: string[];
  /** 팀 코드 → 로고 URL. */
  teamImages: Record<string, string>;
  advanced: boolean;
  /** `ADVANCED`·`ELIMINATED`·그 밖(진행 중). */
  status: string | null;
};

export type BracketTeam = {
  teamCode: string | null;
  teamName: string | null;
  imageUrl: string | null;
  gameWins: number | null;
  won: boolean | null;
};

export type BracketMatch = {
  teamA: BracketTeam;
  teamB: BracketTeam;
  /** `done`·`live`·그 밖(예정). */
  status: string;
  matchId: string | null;
  scheduledTime: Date | null;
  isFinal: boolean;
};

export type BracketRound = { name: string; matches: BracketMatch[] };

export type StandingsBracket = { swiss: BracketSwissRow[]; rounds: BracketRound[] };

export type StandingsResult = {
  league: string;
  supported: boolean;
  reason: string | null;
  scopeLabel: string;
  groups: StandingGroup[];
  bracket: StandingsBracket | null;
};

/** 그릴 대진이 하나라도 있는가. */
export const hasBracket = (r: StandingsResult): boolean =>
  r.bracket !== null && (r.bracket.swiss.length > 0 || r.bracket.rounds.length > 0);
