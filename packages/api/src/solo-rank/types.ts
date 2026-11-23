/**
 * 내 솔랭·월즈 솔랭 도메인 타입.
 *
 * Flutter `features/solo_rank/domain` 과 `features/subscription/domain/player_subscription.dart`
 * 의 널 판단을 복제한다. **경과 시간·몇 분 전은 파싱 시점의 `now` 로 굳힌다**(Dart 가
 * 스냅샷을 만들 때 하는 것과 같다) — 화면이 매초 다시 그리는 것은 `startedAt` 으로 한다.
 */

/** 구독(또는 월즈 명단) 선수 한 명. 응답 필드가 비어도 빈 값으로 채운다(Dart 와 같다). */
export type PlayerSubscription = {
  playerId: number;
  playerName: string;
  playerImageUrl: string;
  role: string;
  teamId: number;
  teamCode: string;
  teamName: string;
  teamImageUrl: string;
  subscribed: boolean;
  /** 서버가 안 주면 켜짐. (선수 상세의 `endEnabled` 기본값과 다르다 — Dart 가 그렇다.) */
  startEnabled: boolean;
  endEnabled: boolean;
};

export type LiveSoloPlayer = {
  name: string;
  teamCode: string;
  champion: string;
  /** 스냅샷 시점의 경과 초. 시작 시각을 모르면 0. */
  elapsedSeconds: number;
  playerImageUrl: string | null;
  championImageUrl: string | null;
  startedAt: Date | null;
  playerId: number | null;
  cheerTotal: number;
  cheerMine: number;
  platform: string | null;
  teamImageUrl: string | null;
};

export type FinishedSoloPlayer = {
  name: string;
  teamCode: string;
  won: boolean;
  /** 스냅샷 시점 기준 몇 분 전. */
  minutesAgo: number;
  durationMinutes: number | null;
  playerImageUrl: string | null;
  cheerTotal: number;
  playerId: number | null;
};

export type SoloRankSnapshot = {
  live: LiveSoloPlayer[];
  finished: FinishedSoloPlayer[];
};

/** 월즈 오늘 전적(선수별). */
export type WorldsTodayRecord = { games: number; wins: number; losses: number };

export type WorldsSoloSnapshot = {
  players: PlayerSubscription[];
  solo: SoloRankSnapshot;
  /** 선수 id → 오늘 전적. */
  today: Record<number, WorldsTodayRecord>;
};
