/**
 * 선수 페이지 도메인 타입.
 *
 * Flutter `features/player/domain/player_detail.dart` 의 널 판단을 복제한다.
 * 두 응답(상세·솔랭)으로 나뉜다. 시각은 서버가 offset 을
 * 안 줄 수 있어 `serverDate` 로 읽는다(KST 가정).
 */

export type PlayerMatchTeam = {
  teamCode: string;
  teamName: string;
  teamImageUrl: string | null;
  wins: number;
  losses: number;
};

export type PlayerNextMatch = {
  matchId: string;
  leagueName: string;
  stage: string;
  scheduledAt: Date | null;
  bestOf: number;
  team: PlayerMatchTeam;
  opponent: PlayerMatchTeam;
  stakeLabel: string | null;
};

export type PlayerLive = {
  championName: string;
  championImageUrl: string | null;
  startedAt: Date | null;
  platform: string | null;
  cheerTotal: number;
  /** 내가 보낸 응원 수. 비회원이면 0. */
  cheerMine: number;
};

export type PlayerLastGame = {
  championName: string;
  championImageUrl: string | null;
  win: boolean;
  kills: number;
  deaths: number;
  assists: number;
  durationSeconds: number;
  endedAt: Date | null;
};

export type PlayerStats = {
  subscriberCount: number;
  cheers7d: number;
};

export type PlayerDetail = {
  playerId: number;
  playerName: string;
  playerImageUrl: string | null;
  role: string;
  teamCode: string;
  teamName: string;
  teamImageUrl: string | null;
  subscribed: boolean;
  startEnabled: boolean;
  endEnabled: boolean;
  live: PlayerLive | null;
  lastGame: PlayerLastGame | null;
  nextMatch: PlayerNextMatch | null;
  stats: PlayerStats;
};

export type PlayerSoloAccount = {
  region: string;
  riotId: string;
  tier: string | null;
  live: boolean;
};

export type PlayerSoloRecent = {
  games: number;
  wins: number;
  losses: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  kda: number;
  gamesPerDay: number;
  avgDurationSeconds: number;
  /** 최근 → 과거 순 승패. */
  results: boolean[];
};

export type PlayerSoloChampion = {
  championName: string;
  championImageUrl: string | null;
  games: number;
  wins: number;
  kda: number;
};

export type PlayerSoloGame = {
  gameId: string;
  championName: string;
  championImageUrl: string | null;
  win: boolean;
  kills: number;
  deaths: number;
  assists: number;
  durationSeconds: number;
  endedAt: Date | null;
  cheerTotal: number;
};

export type PlayerMet = {
  playerId: number;
  playerName: string;
  playerImageUrl: string | null;
  teamCode: string | null;
  teamImageUrl: string | null;
  sameTeamGames: number;
  sameTeamWins: number;
  opponentGames: number;
  opponentWins: number;
  opponentLosses: number;
  lastMetAt: Date | null;
};

export type PlayerSoloRank = {
  accounts: PlayerSoloAccount[];
  recent: PlayerSoloRecent;
  champions: PlayerSoloChampion[];
  games: PlayerSoloGame[];
  metPlayers: PlayerMet[];
};
