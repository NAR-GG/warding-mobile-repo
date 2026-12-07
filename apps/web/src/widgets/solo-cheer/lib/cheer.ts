/**
 * 솔랭 응원 규칙 중 **순수 함수**. 선수 페이지와 홈 솔랭 카드가 같이 쓴다 — Dart
 * `SoloCheerController` 의 계산이다.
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
