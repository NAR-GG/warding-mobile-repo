/** 경기 알림 시트가 다루는 토글 묶음 — Dart `MatchAlarmSheet` 의 상태. */
export type MatchAlarmDraft = {
  setStart: boolean;
  setEnd: boolean;
  liveEvent: boolean;
  kill: boolean;
  baron: boolean;
  dragon: boolean;
  tower: boolean;
  inhibitor: boolean;
};

/** 처음 구독할 때의 초깃값은 전부 켜짐이다(Dart `?? true`). */
export const DEFAULT_MATCH_ALARM: MatchAlarmDraft = {
  setStart: true,
  setEnd: true,
  liveEvent: true,
  kill: true,
  baron: true,
  dragon: true,
  tower: true,
  inhibitor: true,
};

/** 3종이 모두 꺼져 있으면 구독이 의미 없어 확인 버튼을 막는다(Dart `onPressed: null`). */
export const canConfirmMatchAlarm = (d: MatchAlarmDraft): boolean =>
  d.setStart || d.setEnd || d.liveEvent;
