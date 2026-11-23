/**
 * 경기 상세 도메인 타입.
 *
 * Flutter `features/match_detail/domain/*`(`MatchGame`·`MatchChampionPick`·
 * `MatchLiveEvents`)의 널 판단을 복제한다. 경기 자체(`ScheduleMatch`)는 일정과
 * 같은 타입이라 `../match` 를 쓴다.
 */

/** 세트 진행 상태. 서버가 대문자로 주고, 없으면 `SCHEDULED` 다(Dart 와 같다). */
export type MatchGameStatus = 'LIVE' | 'ENDED' | 'SCHEDULED';

export type MatchGame = {
  /** 문자열이다 — 서버가 int64 를 문자열로 주는 경우가 있다. */
  gameId: string;
  /** 1부터. */
  gameOrder: number;
  status: MatchGameStatus;
  vodUrl: string | null;
  winnerTeamCode: string | null;
  recordGameId: number | null;
};

export type ItemEntry = { name: string; iconUrl: string | null; description: string | null };

export type PlayerItems = {
  core: ItemEntry[];
  questItem: ItemEntry | null;
  trinket: ItemEntry | null;
  consumables: ItemEntry[];
};

export type RuneEntry = { name: string; iconUrl: string | null; description: string | null };
export type RuneStyle = { styleName: string; styleIconUrl: string | null; runes: RuneEntry[] };
export type RuneShard = { name: string; iconUrl: string | null; label: string | null };
export type PlayerRunes = { primary: RuneStyle; sub: RuneStyle; shards: RuneShard[] };

export type ChampionPick = {
  /** `top`·`jungle`·`mid`·`bot`·`support` 소문자. */
  position: string;
  championName: string;
  playerName: string;
  championImageUrl: string | null;
  championIconUrl: string | null;
  level: number;
  kills: number;
  deaths: number;
  assists: number;
  creepScore: number;
  totalGoldEarned: number;
  /** 0~1. */
  killParticipation: number;
  /** 0~1. */
  championDamageShare: number;
  wardsPlaced: number;
  wardsDestroyed: number;
  itemImageUrls: string[];
  coreItemImageUrls: string[];
  questItemImageUrl: string | null;
  trinketItemImageUrl: string | null;
  consumableItemImageUrls: string[];
  keystoneIconUrl: string | null;
  subStyleIconUrl: string | null;
  runes: PlayerRunes | null;
  items: PlayerItems | null;
};

export type ChampionBan = { championName: string; championImageUrl: string | null };

export type TeamSummary = {
  kills: number;
  deaths: number;
  assists: number;
  creepScore: number;
  totalGoldEarned: number;
};

export type ChampionTeam = {
  teamName: string;
  teamCode: string | null;
  teamImageUrl: string | null;
  picks: ChampionPick[];
  bans: ChampionBan[];
  summary: TeamSummary;
};

export type TeamObjectives = {
  dragons: number;
  /** 속성명. 영어 소문자(`chemtech`)로 온다 — 한국어일 때도 있어 둘 다 받는다. */
  dragonTypes: string[];
  elders: number;
  barons: number;
  towers: number;
  inhibitors: number;
};

export type MatchChampionPick = {
  gameId: string;
  /** 이 응답이 기준한 프레임 시각(UTC, 접미 없음). */
  frameTimestampUtc: string | null;
  blueTeam: ChampionTeam;
  redTeam: ChampionTeam;
  objectives: { blueTeam: TeamObjectives; redTeam: TeamObjectives };
};

export type LiveEventType =
  | 'kill'
  | 'dragon'
  | 'baron'
  | 'tower'
  | 'inhibitor'
  | 'nexus'
  | 'unknown';

export type LiveEventActor = {
  playerName: string;
  championName: string;
  /** `Blue` | `Red`. */
  teamSide: string;
  championImageUrl: string | null;
};

export type MatchLiveEvent = {
  type: LiveEventType;
  /** `17:34`. */
  gameTime: string;
  gameTimeSeconds: number;
  killer: LiveEventActor | null;
  victim: LiveEventActor | null;
  teamKillCount: number | null;
  subType: string | null;
  teamSide: string | null;
  teamName: string | null;
  count: number | null;
};

export type MatchLiveEvents = {
  gameId: string | null;
  blueTeamName: string | null;
  blueTeamImageUrl: string | null;
  redTeamName: string | null;
  redTeamImageUrl: string | null;
  /** 최신순이다. */
  events: MatchLiveEvent[];
};
