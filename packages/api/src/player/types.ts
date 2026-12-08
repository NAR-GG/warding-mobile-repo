import type { RatingDistribution } from '../rating/types';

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

/**
 * 월즈 세트 한 판 — `GET /api/mobile/players/{id}/worlds` 의 `games[]`(최신순).
 * 실측(2026-12-07, 선수 339): `stage`·`rating` 이 전 세트 null 이었다 — 스펙대로 "모름"으로 읽는다.
 */
export type PlayerWorldsGame = {
  gameId: number;
  playedAt: Date | null;
  win: boolean;
  /** 스테이지(스위스면 이 선수 팀 기준 라운드). 모르면 null. */
  stage: string | null;
  /** 해외 팀은 코드가 없기도 하다 — 그때는 이름으로 그린다. */
  opponentTeamCode: string | null;
  opponentTeamName: string | null;
  opponentTeamImageUrl: string | null;
  championName: string;
  championImageUrl: string | null;
  kills: number;
  deaths: number;
  assists: number;
  /** 이번 월즈 팬 평점 평균. 평점이 없으면 null. */
  rating: number | null;
};

/**
 * 월즈 한줄평 한 건 — 작성자 정보(닉네임·프로필)는 **서버가 주지 않는다**(스펙 `Review`). 대신 그 세트의 상대·
 * 스테이지를 준다. `gameId`·`participantId` 로 평점 상세(`/rating/{gameId}/{participantId}`)에 간다.
 */
export type PlayerWorldsReview = {
  ratingId: number;
  gameId: string;
  participantId: number | null;
  /** 그 세트 진영 원문(`Blue`·`Red`). */
  teamSide: string | null;
  rating: number;
  comment: string | null;
  opponentTeamCode: string | null;
  stage: string | null;
  /** 어느 리그 경기에서 남긴 평인지(`leagueName`, 2026-12-08 추가). 없으면 null. */
  leagueName: string | null;
  createdAt: Date | null;
};

/**
 * 이번 월즈 팬 평점 — 선수 단위 요약. 평점이 없으면 `count` 가 0 이다.
 * **스펙(`Rating`)은 average·count 만 적었지만 실서버는 `distribution`·`reviews`·`reviewCount` 도 준다**
 * (실측 2026-12-08, 선수 339) — 실서버를 따랐다. 분포는 5점 → 1점.
 */
export type PlayerWorldsRating = {
  average: number;
  count: number;
  distribution: RatingDistribution[];
  /** 최신 한줄평 최대 3개. */
  reviews: PlayerWorldsReview[];
  /** 한줄평 전체 수(평점만 남긴 사람은 안 센다). */
  reviewCount: number;
};

export type PlayerWorldsReviewPage = { reviews: PlayerWorldsReview[]; totalCount: number; hasNext: boolean };

/**
 * 선수 전체 평점(리그·시즌 구분 없음) — `GET /api/mobile/players/{id}/ratings`. **월즈 응답의 `rating` 과 같은 모양**이라
 * 타입·매퍼를 그대로 쓴다. 평점 수·분포는 전체를, 한줄평 수·목록은 내가 차단한 회원 글을 뺀 값을 센다(두 수가 다를 수 있다).
 */
export type PlayerRatings = PlayerWorldsRating;
/** `GET /api/mobile/players/{id}/ratings/reviews` — 한줄평 전체(최신순). 월즈 한줄평 페이지와 같은 모양. */
export type PlayerRatingReviewPage = PlayerWorldsReviewPage;

/** 월즈 응답 중 화면이 쓰는 부분(전적·세트별 기록·팬 평점). 지표·챔피언은 아직 쓰는 화면이 없어 옮기지 않는다. */
export type PlayerWorlds = {
  record: { games: number; wins: number; losses: number };
  games: PlayerWorldsGame[];
  /** 평점 정보가 응답에 없으면 null. */
  rating: PlayerWorldsRating | null;
};

// ── 선수 페이지 팬 기능(응원·일정·위키) ─────────────────────────────────────
// `GET/POST /api/mobile/players/{id}/cheers|cheer-messages|schedule|wiki ...` (2026-12-08 배포).
// 스펙 `required` 를 그대로 믿지 않고 값이 없어도 화면이 그려지게 옮긴다.

/** 응원 랭킹 한 줄. `memberName` 이 없으면 빈 문자열(화면이 기본 이름을 쓴다). */
export type PlayerCheerRank = {
  rank: number;
  memberId: number;
  memberName: string;
  count: number;
};

/** 이번 주 응원 — 상시 응원 + 이번 주에 끝난 솔랭 판 응원. 히어로의 "이번 주 응원 N" 과 같은 값이다. */
export type PlayerCheerSummary = {
  /** KST 주 시작일 `YYYY-MM-DD`. */
  weekStart: string;
  weekTotal: number;
  /** 상위 3명. */
  ranking: PlayerCheerRank[];
  /** 내 순위. 비회원이거나 이번 주 응원이 없으면 null. */
  me: PlayerCheerRank | null;
};

export type PlayerCheerMessage = {
  id: number;
  memberId: number;
  memberName: string;
  memberProfileImageUrl: string | null;
  body: string;
  likeCount: number;
  likedByMe: boolean;
  mine: boolean;
  createdAt: Date | null;
};

export type PlayerCheerMessagePage = {
  /** 공개 글 전체 수. */
  total: number;
  items: PlayerCheerMessage[];
  /** 다음 페이지 커서. 마지막이면 null. */
  nextCursor: number | null;
};

/** 일정 한 건의 종류 — 공식 경기(`MATCH`) / 팬 제보(`FAN`). 모르는 값은 `FAN` 으로 본다. */
export type PlayerScheduleType = 'MATCH' | 'FAN';

export type PlayerScheduleTeam = { code: string; name: string; imageUrl: string | null };

export type PlayerScheduleItem = {
  type: PlayerScheduleType;
  id: string;
  /** KST `YYYY-MM-DD`. */
  date: string;
  /** KST `HH:mm`. 시간 미정이면 null. */
  time: string | null;
  title: string;
  /** 서버 원문 — `BROADCAST`·`FANMEET`·`FAN_SUPPORT`·`COLLAB`·`INTERVIEW` 등. 모르는 값도 그대로 둔다. */
  category: string | null;
  place: string | null;
  sourceUrl: string | null;
  /** 팬 일정의 검수 상태 원문(`PENDING` 등). 경기는 null. */
  status: string | null;
  /** 경기일 때만. 블루·레드 순이다. */
  match: { blue: PlayerScheduleTeam; red: PlayerScheduleTeam } | null;
};

export type PlayerSchedule = { from: string; to: string; items: PlayerScheduleItem[] };

export type PlayerWikiParagraph = { id: string; text: string; pendingDelete: boolean };

export type PlayerWikiSection = {
  id: string;
  title: string;
  /** 기본 섹션(`career`·`playstyle`·`episode`) — 지울 수 없다. */
  basic: boolean;
  pendingDelete: boolean;
  paragraphs: PlayerWikiParagraph[];
};

/** 잠긴 기본 정보. 값이 없으면 null. `birthDate` 는 `YYYY-MM-DD`. */
export type PlayerWikiInfo = {
  realName: string | null;
  birthDate: string | null;
  nationality: string | null;
  birthplace: string | null;
  teamName: string | null;
  role: string | null;
};

export type PlayerWiki = {
  playerId: number;
  info: PlayerWikiInfo;
  /** 정보 수정 신청이 검토 중인 항목 — `REAL_NAME`·`BIRTH_DATE`·`NATIONALITY`·`BIRTHPLACE`·`TEAM`. */
  pendingInfoFields: string[];
  /** 저장 때 `baseVersion` 으로 돌려보내는 값. */
  version: number;
  sections: PlayerWikiSection[];
  revisionCount: number;
  editBlocked: boolean;
};

export type PlayerWikiRevision = {
  id: number;
  memberId: number | null;
  memberName: string;
  /** 서버 원문. 값 목록이 스펙에 없다. */
  kind: string;
  summary: string | null;
  sectionTitles: string[];
  addedChars: number;
  removedChars: number;
  pendingDeletes: number;
  /** 서버 원문. 값 목록이 스펙에 없다. */
  status: string;
  reportedByMe: boolean;
  createdAt: Date | null;
};

export type PlayerWikiRevisionPage = { items: PlayerWikiRevision[]; nextCursor: number | null };

export type PlayerWikiRevisionDetail = {
  revisionId: number;
  before: PlayerWikiSection[];
  after: PlayerWikiSection[];
  hidden: boolean;
};
