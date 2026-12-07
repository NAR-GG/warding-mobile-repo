// 구독 도메인 타입.
// Dart `PlayerSubscription`·`TeamNotificationSubscription` 의 기본값을 따른다.

export type PlayerSubscription = {
  playerId: number;
  playerName: string;
  playerImageUrl: string;
  role: string;
  /** 실측 응답에서 팀 4필드는 null 이 올 수 있다(무소속). 0/'' 로 정규화한다. */
  teamId: number;
  teamCode: string;
  teamName: string;
  teamImageUrl: string;
  subscribed: boolean;
  startEnabled: boolean;
  endEnabled: boolean;
};

export type PlayerSubscriptionPage = {
  content: PlayerSubscription[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export type TeamSubscription = {
  teamId: number;
  teamCode: string;
  teamName: string;
  teamImageUrl: string;
  favoriteTeam: boolean;
  subscribed: boolean;
  setStartEnabled: boolean;
  setEndEnabled: boolean;
  liveEventEnabled: boolean;
  killEnabled: boolean;
  baronEnabled: boolean;
  dragonEnabled: boolean;
  towerEnabled: boolean;
  inhibitorEnabled: boolean;
};

/** 선수 알림 변경분 — PUT 본문. */
export type PlayerAlarmUpdate = { startEnabled: boolean; endEnabled: boolean };

/** 팀 알림 변경분 — PUT 본문. */
export type TeamAlarmUpdate = Pick<
  TeamSubscription,
  | 'setStartEnabled'
  | 'setEndEnabled'
  | 'liveEventEnabled'
  | 'killEnabled'
  | 'baronEnabled'
  | 'dragonEnabled'
  | 'towerEnabled'
  | 'inhibitorEnabled'
>;
