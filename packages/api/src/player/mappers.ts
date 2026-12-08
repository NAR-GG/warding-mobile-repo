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
import { toRatingDistribution } from '../rating/mappers';
import type {
  PlayerDetail,
  PlayerLastGame,
  PlayerLive,
  PlayerMatchTeam,
  PlayerMet,
  PlayerNextMatch,
  PlayerSoloRank,
  PlayerCheerMessage,
  PlayerCheerMessagePage,
  PlayerCheerRank,
  PlayerCheerSummary,
  PlayerSchedule,
  PlayerScheduleItem,
  PlayerScheduleTeam,
  PlayerStats,
  PlayerWiki,
  PlayerWikiRevision,
  PlayerWikiRevisionDetail,
  PlayerWikiRevisionPage,
  PlayerWikiSection,
  PlayerWorlds,
  PlayerWorldsRating,
  PlayerWorldsReview,
  PlayerWorldsReviewPage,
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

/** 월즈 탭 응답 → 기록 탭이 쓰는 전적·세트 목록. */
export function toPlayerWorlds(j: Json): PlayerWorlds {
  const r = isObject(j.record) ? j.record : {};
  return {
    record: { games: numOr(r.games, 0), wins: numOr(r.wins, 0), losses: numOr(r.losses, 0) },
    games: list(j.games, (e) => ({
      gameId: numOr(e.gameId, 0),
      playedAt: serverDate(e.playedAt),
      win: boolOr(e.win, false),
      stage: str(e.stage),
      opponentTeamCode: str(e.opponentTeamCode),
      opponentTeamName: str(e.opponentTeamName),
      opponentTeamImageUrl: str(e.opponentTeamImageUrl),
      championName: strOr(e.championName, ''),
      championImageUrl: str(e.championImageUrl),
      kills: numOr(e.kills, 0),
      deaths: numOr(e.deaths, 0),
      assists: numOr(e.assists, 0),
      rating: isObject(e.rating) ? num(e.rating.average) : null,
    })),
    rating: isObject(j.rating) ? toWorldsRating(j.rating) : null,
  };
}

const worldsReview = (j: Json): PlayerWorldsReview => ({
  ratingId: numOr(j.ratingId, 0),
  gameId: idStr(j.gameId),
  participantId: num(j.participantId),
  teamSide: str(j.teamSide),
  rating: numOr(j.rating, 0),
  comment: str(j.comment),
  opponentTeamCode: str(j.opponentTeamCode),
  stage: str(j.stage),
  leagueName: str(j.leagueName),
  createdAt: serverDate(j.createdAt),
});

export function toWorldsRating(j: Json): PlayerWorldsRating {
  const reviews = list(j.reviews, worldsReview);
  return {
    average: dbl(j.average),
    count: numOr(j.count, 0),
    distribution: list(j.distribution, toRatingDistribution),
    reviews,
    reviewCount: numOr(j.reviewCount, reviews.length),
  };
}

/** `GET /api/mobile/players/{id}/worlds/reviews` — 한줄평 전체 보기(최신순 페이지). */
export function toPlayerWorldsReviewPage(j: Json): PlayerWorldsReviewPage {
  const reviews = list(j.reviews, worldsReview);
  return { reviews, totalCount: numOr(j.totalCount, reviews.length), hasNext: boolOr(j.hasNext, false) };
}


/** `GET /api/mobile/players/{id}/ratings` — 월즈 `rating` 과 같은 모양. */
export const toPlayerRatings = toWorldsRating;

/** `GET /api/mobile/players/{id}/ratings/reviews` — 월즈 한줄평 페이지와 같은 모양. */
export const toPlayerRatingReviewPage = toPlayerWorldsReviewPage;

// ── 선수 페이지 팬 기능(응원·일정·위키) ─────────────────────────────────────

const cheerRank = (j: Json): PlayerCheerRank => ({
  rank: numOr(j.rank, 0),
  memberId: numOr(j.memberId, 0),
  memberName: strOr(j.memberName, ''),
  count: numOr(j.count, 0),
});

/** `GET`·`POST /api/mobile/players/{id}/cheers`. */
export function toPlayerCheerSummary(j: Json): PlayerCheerSummary {
  return {
    weekStart: strOr(j.weekStart, ''),
    weekTotal: numOr(j.weekTotal, 0),
    ranking: list(j.ranking, cheerRank),
    me: isObject(j.me) ? cheerRank(j.me) : null,
  };
}

const cheerMessage = (j: Json): PlayerCheerMessage => ({
  id: numOr(j.id, 0),
  memberId: numOr(j.memberId, 0),
  memberName: strOr(j.memberName, ''),
  memberProfileImageUrl: str(j.memberProfileImageUrl),
  body: strOr(j.body, ''),
  likeCount: numOr(j.likeCount, 0),
  likedByMe: boolOr(j.likedByMe, false),
  mine: boolOr(j.mine, false),
  // 이 응답은 offset 이 붙은 ISO 다(스펙 date-time). 없으면 KST 로 본다(`serverDate`).
  createdAt: serverDate(j.createdAt),
});

/** `GET /api/mobile/players/{id}/cheer-messages`. */
export function toPlayerCheerMessagePage(j: Json): PlayerCheerMessagePage {
  const items = list(j.items, cheerMessage);
  return { total: numOr(j.total, items.length), items, nextCursor: num(j.nextCursor) };
}

/**
 * 시각 → `HH:mm`. 스펙은 `LocalTime` 객체(`{hour,minute,...}`)로 적혀 있지만 실제 직렬화는
 * `"HH:mm:ss"` 문자열일 수도, `[h,m]` 배열일 수도 있다 — 셋 다 읽고, 못 읽으면 null(시간 미정).
 */
export function toHm(v: unknown): string | null {
  const pad = (n: number) => String(n).padStart(2, '0');
  const ok = (h: number | null, m: number | null) =>
    h !== null && m !== null && h >= 0 && h <= 23 && m >= 0 && m <= 59 ? `${pad(h)}:${pad(m)}` : null;
  if (typeof v === 'string') {
    const m = /^(\d{1,2}):(\d{2})/.exec(v.trim());
    return m ? ok(Number(m[1]), Number(m[2])) : null;
  }
  if (Array.isArray(v)) return ok(num(v[0]), num(v[1]));
  if (isObject(v)) return ok(num(v.hour), num(v.minute));
  return null;
}

const scheduleTeam = (j: Json, p: 'blue' | 'red'): PlayerScheduleTeam => ({
  code: strOr(j[`${p}TeamCode`], ''),
  name: strOr(j[`${p}TeamName`], ''),
  imageUrl: str(j[`${p}TeamImageUrl`]),
});

const scheduleItem = (j: Json): PlayerScheduleItem => ({
  // 모르는 type 은 팬 일정으로 본다 — 경기로 오인해 팀 로고를 그리지 않게.
  type: j.type === 'MATCH' ? 'MATCH' : 'FAN',
  id: idStr(j.id),
  date: strOr(j.date, ''),
  time: toHm(j.time),
  title: strOr(j.title, ''),
  category: str(j.category),
  place: str(j.place),
  sourceUrl: str(j.sourceUrl),
  status: str(j.status),
  match: isObject(j.match) ? { blue: scheduleTeam(j.match, 'blue'), red: scheduleTeam(j.match, 'red') } : null,
});

/** `GET /api/mobile/players/{id}/schedule`. 날짜가 없는 항목은 날짜별 목록에 둘 곳이 없어 뺀다. */
export function toPlayerSchedule(j: Json): PlayerSchedule {
  return {
    from: strOr(j.from, ''),
    to: strOr(j.to, ''),
    items: list(j.items, scheduleItem).filter((i) => i.date !== '' && i.id !== ''),
  };
}

const wikiSection = (j: Json): PlayerWikiSection => ({
  id: idStr(j.id),
  title: strOr(j.title, ''),
  basic: boolOr(j.basic, false),
  pendingDelete: boolOr(j.pendingDelete, false),
  paragraphs: list(j.paragraphs, (p) => ({
    id: idStr(p.id),
    text: strOr(p.text, ''),
    pendingDelete: boolOr(p.pendingDelete, false),
  })),
});

/** 응답의 섹션 배열 — 위키 본문·이력 상세가 같이 쓴다. */
export const toWikiSections = (v: unknown): PlayerWikiSection[] => list(v, wikiSection);

/** `GET`·`PUT /api/mobile/players/{id}/wiki`. */
export function toPlayerWiki(j: Json): PlayerWiki {
  const i = isObject(j.info) ? j.info : {};
  // 빈 문자열은 "값 없음" 과 같게 본다 — 화면이 "-" 를 그린다.
  const text = (v: unknown) => {
    const s = str(v);
    return s === null || s.trim() === '' ? null : s;
  };
  return {
    playerId: numOr(j.playerId, 0),
    info: {
      realName: text(i.realName),
      birthDate: text(i.birthDate),
      nationality: text(i.nationality),
      birthplace: text(i.birthplace),
      teamName: text(i.teamName),
      role: text(i.role),
    },
    pendingInfoFields: Array.isArray(j.pendingInfoFields)
      ? j.pendingInfoFields.filter((x): x is string => typeof x === 'string')
      : [],
    version: numOr(j.version, 0),
    sections: toWikiSections(j.sections),
    revisionCount: numOr(j.revisionCount, 0),
    editBlocked: boolOr(j.editBlocked, false),
  };
}

const wikiRevision = (j: Json): PlayerWikiRevision => ({
  id: numOr(j.id, 0),
  memberId: num(j.memberId),
  memberName: strOr(j.memberName, ''),
  kind: strOr(j.kind, ''),
  summary: str(j.summary),
  sectionTitles: Array.isArray(j.sectionTitles)
    ? j.sectionTitles.filter((x): x is string => typeof x === 'string')
    : [],
  addedChars: numOr(j.addedChars, 0),
  removedChars: numOr(j.removedChars, 0),
  pendingDeletes: numOr(j.pendingDeletes, 0),
  status: strOr(j.status, ''),
  reportedByMe: boolOr(j.reportedByMe, false),
  createdAt: serverDate(j.createdAt),
});

/** `GET /api/mobile/players/{id}/wiki/revisions`. */
export function toPlayerWikiRevisionPage(j: Json): PlayerWikiRevisionPage {
  return { items: list(j.items, wikiRevision), nextCursor: num(j.nextCursor) };
}

/** `GET /api/mobile/players/{id}/wiki/revisions/{revisionId}`. */
export function toPlayerWikiRevisionDetail(j: Json): PlayerWikiRevisionDetail {
  return {
    revisionId: numOr(j.revisionId, 0),
    before: toWikiSections(j.before),
    after: toWikiSections(j.after),
    hidden: boolOr(j.hidden, false),
  };
}
