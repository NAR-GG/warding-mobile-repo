/**
 * 선수 페이지 쓰기·실시간 규칙 중 **순수 함수**만 모았다.
 *
 * 상태를 쥐는 쪽은 `ui/PlayerStage.tsx` 이고, 여기는 Dart 원본과 같은 규칙을
 * 테스트로 지키려고 분리했다 — `SoloCheerController`·`liveElapsed`·
 * `MatchAlarmSheet` 의 계산이다.
 */

/** 한 요청에 실을 수 있는 응원 수(Dart `SoloCheerController.maxPerRequest`). */
export const MAX_CHEERS_PER_REQUEST = 30;

/** 디바운스 1초·최대 대기 3초(Dart 기본값). */
export const CHEER_DEBOUNCE_MS = 1000;
export const CHEER_MAX_WAIT_MS = 3000;

/** 이번 요청에 실을 응원 수. 남은 게 없으면 0. */
export const nextCheerBatch = (pending: number): number =>
  Math.min(Math.max(pending, 0), MAX_CHEERS_PER_REQUEST);

/**
 * 서버가 알려 준 합계를 로컬에 합친다. **줄이지 않는다**(Dart `sync`·`_flush` 가
 * `if (r.total > e.total)` 만 올린다) — 아직 못 보낸 내 탭이 있어 로컬이 더 클
 * 수 있고, 폴링 응답이 그걸 되돌리면 숫자가 깜빡인다.
 */
export function mergeCheer(
  local: { total: number; mine: number },
  server: { total: number; mine: number },
): { total: number; mine: number } {
  return {
    total: Math.max(local.total, server.total),
    mine: Math.max(local.mine, server.mine),
  };
}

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

/**
 * 선수 구독 시트에서 구독 직후 알림을 서버 기본값(시작 켜짐·종료 꺼짐)과
 * 맞춰야 하는가. 다를 때만 PUT 을 더 보낸다(Dart `setSubscribed`).
 */
export const needsAlarmSync = (start: boolean, end: boolean): boolean => !start || end;
