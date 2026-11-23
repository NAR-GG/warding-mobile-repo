import { type Json, boolOr, date, isObject, list, num, numOr, obj, str, strOr } from '../json';
import type {
  BracketMatch,
  BracketRound,
  BracketSwissRow,
  BracketTeam,
  StandingGroup,
  StandingRow,
  StandingsBracket,
  StandingsResult,
} from './types';

export function toStandingRow(j: Json): StandingRow {
  return {
    rank: numOr(j.rank, 0),
    teamCode: strOr(j.teamCode, ''),
    teamName: strOr(j.teamName, ''),
    imageUrl: str(j.imageUrl),
    wins: numOr(j.wins, 0),
    losses: numOr(j.losses, 0),
    setDiff: numOr(j.setDiff, 0),
  };
}

const toGroup = (j: Json): StandingGroup => ({
  name: strOr(j.name, ''),
  rows: list(j.rows, toStandingRow),
});

function toSwissRow(j: Json): BracketSwissRow {
  const teamImages: Record<string, string> = {};
  for (const t of list(j.teams, (x) => x)) {
    const code = str(t.teamCode);
    const image = str(t.imageUrl);
    if (code !== null && image !== null) teamImages[code] = image;
  }
  return {
    record: strOr(j.record, ''),
    teamCodes: Array.isArray(j.teamCodes)
      ? j.teamCodes.filter((c): c is string => typeof c === 'string')
      : [],
    teamImages,
    advanced: boolOr(j.advanced, false),
    status: str(j.status),
  };
}

function toTeam(v: unknown): BracketTeam {
  const j = isObject(v) ? v : {};
  const code = str(j.teamCode);
  return {
    teamCode: code === null || code === '' ? null : code,
    teamName: str(j.teamName),
    imageUrl: str(j.imageUrl),
    gameWins: num(j.gameWins),
    won: typeof j.won === 'boolean' ? j.won : null,
  };
}

function toMatch(j: Json): BracketMatch {
  const id = j.matchId;
  return {
    teamA: toTeam(j.teamA),
    teamB: toTeam(j.teamB),
    status: strOr(j.status, 'upcoming'),
    matchId: id === null || id === undefined ? null : String(id),
    // 서버는 UTC(`Z`)로 준다 — 오프셋이 있어 그대로 파싱한다.
    scheduledTime: date(j.scheduledTime),
    isFinal: boolOr(j.isFinal, false),
  };
}

const toRound = (j: Json): BracketRound => ({
  name: strOr(j.name, ''),
  matches: list(j.matches, toMatch),
});

function toBracket(j: Json): StandingsBracket {
  return { swiss: list(j.swiss, toSwissRow), rounds: list(j.rounds, toRound) };
}

/** `GET /api/standings?league=` */
export function toStandingsResult(json: unknown): StandingsResult {
  if (!isObject(json)) throw new TypeError('standings: 객체가 아니다');
  return {
    league: strOr(json.league, ''),
    supported: boolOr(json.supported, false),
    reason: str(json.reason),
    scopeLabel: strOr(json.scopeLabel, ''),
    groups: list(json.groups, toGroup),
    bracket: obj(json.bracket, toBracket),
  };
}
