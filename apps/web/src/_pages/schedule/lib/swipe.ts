// 캘린더 좌우 스와이프 판정 — 네이티브 `PageView`(PageScrollPhysics) 규칙을 옮겼다.

/** 이 속도(px/s) 이상으로 끌던 방향으로 튕기면 덜 끌었어도 넘긴다. */
export const SWIPE_FLING_VELOCITY = 200;

/**
 * 손을 뗐을 때 넘길 방향 — 1: 다음(왼쪽으로 밀었다), -1: 이전, 0: 제자리.
 * 폭 절반을 넘겼거나, 끌던 방향으로 튕겼으면 넘긴다. 반대로 튕기면 절반을 넘겼어도 돌아온다.
 */
export function swipeCommit(dx: number, vx: number, width: number): -1 | 0 | 1 {
  if (dx === 0) return 0;
  const dir = dx < 0 ? 1 : -1;
  if (Math.abs(vx) >= SWIPE_FLING_VELOCITY) return Math.sign(vx) === Math.sign(dx) ? dir : 0;
  return Math.abs(dx) >= width / 2 ? dir : 0;
}
