import { type Json, isObject, list, num, numOr, obj, str, strOr } from '../json';
import { toScheduleMatch } from '../match';
import type { ScheduleMatch } from '../match';
import type {
  ChampionBan,
  ChampionPick,
  ChampionTeam,
  ItemEntry,
  LiveEventActor,
  LiveEventType,
  MatchChampionPick,
  MatchGame,
  MatchGameStatus,
  MatchLiveEvent,
  MatchLiveEvents,
  PlayerItems,
  PlayerRunes,
  RuneEntry,
  RuneShard,
  RuneStyle,
  TeamObjectives,
  TeamSummary,
} from './types';

const strList = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

// ── 세트 목록 ─────────────────────────────────────────────

function status(v: unknown): MatchGameStatus {
  const s = typeof v === 'string' ? v.toUpperCase() : 'SCHEDULED';
  return s === 'LIVE' || s === 'ENDED' ? s : 'SCHEDULED';
}

function game(j: Json): MatchGame {
  return {
    // 문자열 또는 정수로 온다(Dart 도 둘 다 받는다).
    gameId: j.gameId === null || j.gameId === undefined ? '' : String(j.gameId),
    gameOrder: numOr(j.gameOrder ?? j.setNumber ?? j.order, 0),
    status: status(j.status),
    vodUrl: str(j.vodUrl),
    winnerTeamCode: str(j.winnerTeamCode),
    recordGameId: num(j.recordGameId),
  };
}

/**
 * `GET /matches/{id}/games` — 응답은 `{ games: [...] }` 이거나 배열 자체다.
 * 최상위에 팀 정보(`blueTeam`)가 있으면 경기 정보도 함께 돌려준다(Dart 와 같다).
 * 세트는 `gameOrder` 오름차순으로 정렬한다.
 */
export function toMatchGames(
  json: unknown,
  matchId: string,
): { games: MatchGame[]; match: ScheduleMatch | null } {
  let raw: unknown = [];
  let match: ScheduleMatch | null = null;
  if (Array.isArray(json)) {
    raw = json;
  } else if (isObject(json)) {
    raw = json.games;
    if ('teamA' in json || 'blueTeam' in json) {
      try {
        match = toScheduleMatch({ matchId, ...json });
      } catch {
        match = null;
      }
    }
  }
  return {
    games: list(raw, game).sort((a, b) => a.gameOrder - b.gameOrder),
    match,
  };
}

/** `GET /matches/{id}` — 단일 경기. 일정 목록의 한 건과 같은 모양이다. */
export function toMatchInfo(json: unknown): ScheduleMatch {
  if (!isObject(json)) throw new TypeError('match: 객체가 아니다');
  return toScheduleMatch(json);
}

// ── 챔피언 픽 ─────────────────────────────────────────────

function item(j: Json): ItemEntry {
  return { name: strOr(j.name, ''), iconUrl: str(j.iconUrl), description: str(j.description) };
}

function items(j: Json): PlayerItems {
  return {
    core: list(j.core, item),
    questItem: obj(j.questItem, item),
    trinket: obj(j.trinket, item),
    consumables: list(j.consumables, item),
  };
}

function rune(j: Json): RuneEntry {
  return { name: strOr(j.name, ''), iconUrl: str(j.iconUrl), description: str(j.description) };
}

function runeStyle(raw: unknown): RuneStyle {
  const j = isObject(raw) ? raw : {};
  return {
    styleName: strOr(j.styleName, ''),
    styleIconUrl: str(j.styleIconUrl),
    runes: list(j.runes, rune),
  };
}

function shard(j: Json): RuneShard {
  return { name: strOr(j.name, ''), iconUrl: str(j.iconUrl), label: str(j.label) };
}

function runes(j: Json): PlayerRunes {
  return { primary: runeStyle(j.primary), sub: runeStyle(j.sub), shards: list(j.shards, shard) };
}

function pick(j: Json): ChampionPick {
  return {
    position: strOr(j.position, ''),
    championName: strOr(j.championName, ''),
    playerName: strOr(j.playerName, ''),
    championImageUrl: str(j.championImageUrl),
    championIconUrl: str(j.championIconUrl),
    level: numOr(j.level, 0),
    kills: numOr(j.kills, 0),
    deaths: numOr(j.deaths, 0),
    assists: numOr(j.assists, 0),
    creepScore: numOr(j.creepScore, 0),
    totalGoldEarned: numOr(j.totalGoldEarned, 0),
    killParticipation: numOr(j.killParticipation, 0),
    championDamageShare: numOr(j.championDamageShare, 0),
    wardsPlaced: numOr(j.wardsPlaced, 0),
    wardsDestroyed: numOr(j.wardsDestroyed, 0),
    itemImageUrls: strList(j.itemImageUrls),
    coreItemImageUrls: strList(j.coreItemImageUrls),
    questItemImageUrl: str(j.questItemImageUrl),
    trinketItemImageUrl: str(j.trinketItemImageUrl),
    consumableItemImageUrls: strList(j.consumableItemImageUrls),
    keystoneIconUrl: str(j.keystoneIconUrl),
    subStyleIconUrl: str(j.subStyleIconUrl),
    runes: obj(j.runes, runes),
    items: obj(j.items, items),
  };
}

function ban(j: Json): ChampionBan {
  return { championName: strOr(j.championName, ''), championImageUrl: str(j.championImageUrl) };
}

function summary(raw: unknown): TeamSummary {
  const j = isObject(raw) ? raw : {};
  return {
    kills: numOr(j.kills, 0),
    deaths: numOr(j.deaths, 0),
    assists: numOr(j.assists, 0),
    creepScore: numOr(j.creepScore, 0),
    totalGoldEarned: numOr(j.totalGoldEarned, 0),
  };
}

function team(raw: unknown): ChampionTeam {
  const j = isObject(raw) ? raw : {};
  return {
    teamName: strOr(j.teamName, ''),
    teamCode: str(j.teamCode),
    teamImageUrl: str(j.teamImageUrl),
    picks: list(j.picks, pick),
    bans: list(j.bans, ban),
    summary: summary(j.summary),
  };
}

function teamObjectives(raw: unknown): TeamObjectives {
  const j = isObject(raw) ? raw : {};
  return {
    dragons: numOr(j.dragons, 0),
    dragonTypes: strList(j.dragonTypes),
    elders: numOr(j.elders, 0),
    barons: numOr(j.barons, 0),
    towers: numOr(j.towers, 0),
    inhibitors: numOr(j.inhibitors, 0),
  };
}

/** `GET /live/games/{gameId}/champions`. */
export function toMatchChampionPick(json: unknown): MatchChampionPick {
  if (!isObject(json)) throw new TypeError('champions: 객체가 아니다');
  const o = isObject(json.objectives) ? json.objectives : {};
  return {
    gameId: strOr(json.gameId, ''),
    frameTimestampUtc: str(json.frameTimestampUtc),
    blueTeam: team(json.blueTeam),
    redTeam: team(json.redTeam),
    objectives: { blueTeam: teamObjectives(o.blueTeam), redTeam: teamObjectives(o.redTeam) },
  };
}

// ── 라이브 이벤트 ─────────────────────────────────────────

const EVENT_TYPES: Record<string, LiveEventType> = {
  KILL: 'kill',
  DRAGON: 'dragon',
  BARON: 'baron',
  TOWER: 'tower',
  INHIBITOR: 'inhibitor',
  NEXUS: 'nexus',
};

function actor(j: Json): LiveEventActor {
  return {
    playerName: strOr(j.playerName, ''),
    championName: strOr(j.championName, ''),
    teamSide: strOr(j.teamSide, ''),
    championImageUrl: str(j.championImageUrl),
  };
}

function event(j: Json): MatchLiveEvent {
  return {
    type: EVENT_TYPES[strOr(j.type, '').toUpperCase()] ?? 'unknown',
    gameTime: strOr(j.gameTime, ''),
    gameTimeSeconds: numOr(j.gameTimeSeconds, 0),
    killer: obj(j.killer, actor),
    victim: obj(j.victim, actor),
    teamKillCount: num(j.teamKillCount),
    subType: str(j.subType),
    teamSide: str(j.teamSide),
    teamName: str(j.teamName),
    count: num(j.count),
  };
}

/** `GET /live/games/{gameId}/events`(최신순). */
export function toMatchLiveEvents(json: unknown): MatchLiveEvents {
  if (!isObject(json)) throw new TypeError('events: 객체가 아니다');
  return {
    gameId: str(json.gameId),
    blueTeamName: str(json.blueTeamName),
    blueTeamImageUrl: str(json.blueTeamImageUrl),
    redTeamName: str(json.redTeamName),
    redTeamImageUrl: str(json.redTeamImageUrl),
    events: list(json.events, event),
  };
}
