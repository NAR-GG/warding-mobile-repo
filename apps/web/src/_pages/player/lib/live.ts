/**
 * 선수 페이지 쓰기·실시간 규칙 중 **순수 함수**만 모았다.
 *
 * 상태를 쥐는 쪽은 `ui/PlayerStage.tsx` 이고, 여기는 Dart 원본과 같은 규칙을
 * 테스트로 지키려고 분리했다 — `SoloCheerController`·`liveElapsed`·
 * `MatchAlarmSheet` 의 계산이다.
 */

/** 경과 초. 시작 시각을 알면 지금과의 차, 아니면 서버 값(음수는 0). */
export function liveSeconds(startedAt: Date | null, snapshot: number, now: Date): number {
  if (startedAt === null) return Math.max(0, snapshot);
  return Math.max(0, Math.floor((now.getTime() - startedAt.getTime()) / 1000));
}

/** `m:ss`, 한 시간 넘으면 `h:mm:ss`(Dart `formatElapsed`). */
export function formatElapsed(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** 폴링 주기(Dart `Timer.periodic(5s)`). */
export const LIVE_POLL_MS = 5000;

/**
 * 선수 구독 시트에서 구독 직후 알림을 서버 기본값(시작 켜짐·종료 꺼짐)과
 * 맞춰야 하는가. 다를 때만 PUT 을 더 보낸다(Dart `setSubscribed`).
 */
export const needsAlarmSync = (start: boolean, end: boolean): boolean => !start || end;
