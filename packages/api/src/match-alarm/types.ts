/**
 * 경기 알림 도메인 타입.
 *
 * Flutter `features/match_detail/domain/match_subscription_status.dart` 와
 * `match_list/.../match_alarm_sheet.dart` 의 `MatchAlarmResult` 를 옮긴다.
 */

/** 알림 종류별 토글. 서버 기본값은 전부 켜짐이다. */
export type MatchAlarmFlags = {
  setStart: boolean;
  setEnd: boolean;
  liveEvent: boolean;
  /** 라이브 이벤트 세부 5종. `liveEvent` 가 false 면 서버가 쓰지 않는다. */
  kill: boolean;
  baron: boolean;
  dragon: boolean;
  tower: boolean;
  inhibitor: boolean;
};

export type MatchSubscriptionStatus = MatchAlarmFlags & {
  matchId: string;
  subscribed: boolean;
};
