/**
 * 알림 잠자기(방해금지 시간) 설정.
 *
 * Flutter `features/notification/domain/quiet_hours.dart` 의 복제다. 서버는
 * 시각을 `"HH:mm"`(초 없음)으로 주고받고, 켜진 시간대의 푸시는 소리 없이
 * 알림함에만 쌓인다.
 */
export type QuietHours = {
  enabled: boolean;
  /** `"HH:mm"`. */
  start: string;
  /** `"HH:mm"`. */
  end: string;
};

/** 서버 기본값과 같은 초기 상태(Dart `QuietHours.initial`). */
export const QUIET_HOURS_INITIAL: QuietHours = { enabled: false, start: '01:00', end: '08:00' };

/** 시작 == 종료는 서버가 400 을 준다 — 왕복 전에 막는다. */
export const isSameTime = (q: QuietHours): boolean => q.start === q.end;
