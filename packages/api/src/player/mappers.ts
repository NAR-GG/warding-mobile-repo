import {
  type Json,
  boolOr,
  isObject,
  list,
  num,
  numOr,
  serverDate,
  str,
  strOr,
} from '../json';
import type {
  PlayerDetail,
  PlayerLastGame,
  PlayerLive,
  PlayerMatchTeam,
  PlayerMet,
  PlayerNextMatch,
  PlayerSoloRank,
  PlayerStats,
} from './types';

/** `(v as num?)?.toDouble() ?? 0` — 값이 없으면 0. */
const dbl = (v: unknown): number => num(v) ?? 0;

/** id 는 숫자·문자열 어느 쪽으로 와도 문자열로 본다(Dart `toString()`). */
const idStr = (v: unknown): string => (v === null || v === undefined ? '' : String(v));

function matchTeam(j: Json): PlayerMatchTeam {
  return {
    teamCode: strOr(j.teamCode, ''),
    teamName: strOr(j.teamName, ''),
    teamImageUrl: str(j.teamImageUrl),
    wins: numOr(j.wins, 0),
    losses: numOr(j.losses, 0),
  };
}

function nextMatch(j: Json): PlayerNextMatch {
  return {
    matchId: idStr(j.matchId),
    leagueName: strOr(j.leagueName, ''),
    stage: strOr(j.stage, ''),
    scheduledAt: serverDate(j.scheduledAt),
    bestOf: numOr(j.bestOf, 0),
    team: matchTeam(isObject(j.team) ? j.team : {}),
    opponent: matchTeam(isObject(j.opponent) ? j.opponent : {}),
    stakeLabel: str(j.stakeLabel),
  };
}

function live(j: Json): PlayerLive {
  return {
    championName: strOr(j.championName, ''),
    championImageUrl: str(j.championImageUrl),
    startedAt: serverDate(j.startedAt),
    platform: str(j.platform),
    cheerTotal: numOr(j.cheerTotal, 0),
    cheerMine: numOr(j.cheerMine, 0),
  };
}

function lastGame(j: Json): PlayerLastGame {
  return {
    championName: strOr(j.championName, ''),
    championImageUrl: str(j.championImageUrl),
    win: boolOr(j.win, false),
    kills: numOr(j.kills, 0),
    deaths: numOr(j.deaths, 0),
    assists: numOr(j.assists, 0),
    durationSeconds: numOr(j.durationSeconds, 0),
    endedAt: serverDate(j.endedAt),
  };
}

function stats(j: Json): PlayerStats {
  return {
    subscriberCount: numOr(j.subscriberCount, 0),
    cheers7d: numOr(j.cheers7d, 0),
  };
}

export function toPlayerDetail(j: Json): PlayerDetail {
  return {
    playerId: numOr(j.playerId, 0),
    playerName: strOr(j.playerName, ''),
    playerImageUrl: str(j.playerImageUrl),
    role: strOr(j.role, ''),
    teamCode: strOr(j.teamCode, ''),
    teamName: strOr(j.teamName, ''),
    teamImageUrl: str(j.teamImageUrl),
    subscribed: boolOr(j.subscribed, false),
    // Dart 와 같다 — 시작 알림은 기본 켜짐, 종료 알림은 기본 꺼짐.
    startEnabled: boolOr(j.startEnabled, true),
    endEnabled: boolOr(j.endEnabled, false),
    live: isObject(j.live) ? live(j.live) : null,
    lastGame: isObject(j.lastGame) ? lastGame(j.lastGame) : null,
    nextMatch: isObject(j.nextMatch) ? nextMatch(j.nextMatch) : null,
    stats: stats(isObject(j.stats) ? j.stats : {}),
  };
}

function met(j: Json): PlayerMet {
  return {
    playerId: numOr(j.playerId, 0),
    playerName: strOr(j.playerName, ''),
    playerImageUrl: str(j.playerImageUrl),
    teamCode: str(j.teamCode),
    teamImageUrl: str(j.teamImageUrl),
    sameTeamGames: numOr(j.sameTeamGames, 0),
    sameTeamWins: numOr(j.sameTeamWins, 0),
    opponentGames: numOr(j.opponentGames, 0),
    opponentWins: numOr(j.opponentWins, 0),
    opponentLosses: numOr(j.opponentLosses, 0),
    lastMetAt: serverDate(j.lastMetAt),
  };
}

export function toPlayerSoloRank(j: Json): PlayerSoloRank {
  const r = isObject(j.recent) ? j.recent : {};
  return {
    accounts: list(j.accounts, (e) => ({
      region: strOr(e.region, ''),
      riotId: strOr(e.riotId, ''),
      tier: str(e.tier),
      live: boolOr(e.live, false),
    })),
    recent: {
      games: numOr(r.games, 0),
      wins: numOr(r.wins, 0),
      losses: numOr(r.losses, 0),
      avgKills: dbl(r.avgKills),
      avgDeaths: dbl(r.avgDeaths),
      avgAssists: dbl(r.avgAssists),
      kda: dbl(r.kda),
      gamesPerDay: dbl(r.gamesPerDay),
      avgDurationSeconds: numOr(r.avgDurationSeconds, 0),
      results: Array.isArray(r.results) ? r.results.map((x) => x === true) : [],
    },
    champions: list(j.champions, (e) => ({
      championName: strOr(e.championName, ''),
      championImageUrl: str(e.championImageUrl),
      games: numOr(e.games, 0),
      wins: numOr(e.wins, 0),
      kda: dbl(e.kda),
    })),
    games: list(j.games, (e) => ({
      gameId: idStr(e.gameId),
      championName: strOr(e.championName, ''),
      championImageUrl: str(e.championImageUrl),
      win: boolOr(e.win, false),
      kills: numOr(e.kills, 0),
      deaths: numOr(e.deaths, 0),
      assists: numOr(e.assists, 0),
      durationSeconds: numOr(e.durationSeconds, 0),
      endedAt: serverDate(e.endedAt),
      cheerTotal: numOr(e.cheerTotal, 0),
    })),
    metPlayers: list(j.metPlayers, met),
  };
}
