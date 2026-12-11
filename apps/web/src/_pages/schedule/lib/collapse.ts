// 일정 캘린더의 접기 규칙. 네이티브 `schedule_screen.dart` 의 `_handleListScroll` 을 옮긴 순수 함수다.

/**
 * 월간 ↔ 주간. 기본은 주간 한 줄이고(목업 v3), 월간은 월 라벨·손잡이를 눌러 그 자리에서 편다.
 * 네이티브에 있던 주간 아래 **숨김** 단계는 관성 스크롤까지 세서 한 번 휙 쓸기만 해도 캘린더가 통째로
 * 사라져(측정: 손가락 60px + 관성 300px) 없앴다.
 */
export type CalendarMode = 'month' | 'week';

/**
 * 같은 방향으로 이만큼 내려야 접는다(px). 네이티브 `_collapseToggleDelta` 는 12 였는데,
 * 웹에서 손가락이 살짝만 움직여도 캘린더가 접혀 목록이 튀어 올랐다 — 의도한 스크롤일 때만 접는다.
 */
export const COLLAPSE_DELTA = 40;

/**
 * 사용자가 민 스크롤 한 번(`delta`, 아래로 +)을 반영한다. 펼친 월간에서 40px 내리면 주간으로 접는다.
 * 펴는 것은 스크롤이 아니라 월 라벨·손잡이의 몫이다 — 맨 위에 닿았다고 펴면 보던 자리가 밀려난다.
 */
export function collapseStep(
  state: { mode: CalendarMode; acc: number },
  delta: number,
): { mode: CalendarMode; acc: number } {
  if (delta === 0) return state;
  const down = delta > 0;
  const acc = down === state.acc > 0 ? state.acc + delta : delta;
  if (acc >= COLLAPSE_DELTA && state.mode === 'month') return { mode: 'week', acc: 0 };
  return { mode: state.mode, acc };
}
