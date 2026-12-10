// 일정 캘린더의 접기 규칙과 날짜 칸 칩 수. 네이티브 `schedule_screen.dart` ·
// `calendar_match_chip_stack.dart` 를 그대로 옮긴 순수 함수다.

// ── 날짜 칸의 칩 수 ───────────────────────────────────────────
// 단위는 scale 을 곱하기 전 값이라 비율이 같으면 같은 결과다(웹은 `calc(n * var(--scale))`).

/** 월간 한 줄 높이 — `ScheduleCalendar.monthRowHeight`. */
export const MONTH_ROW_HEIGHT = 56;
/** 주간 한 줄 높이 — `ScheduleWeekCalendar.rowHeight`. */
export const WEEK_ROW_HEIGHT = 64;
/** 날짜 숫자 줄 높이 — 숫자 14 + 위아래 2 + 2. */
const DAY_NUMBER_BLOCK = 18;
const CHIP_HEIGHT = 15;
const CHIP_GAP = 1;
const DOTS_HEIGHT = 13;

/**
 * 칸 하나에 그릴 칩 수와 넘침 표시(dots) 여부. 칩이 전부 들어가면 `dots: false`, 아니면
 * dots 자리를 빼고 들어가는 만큼만 그린다.
 */
export function visibleChips(count: number, rowHeight: number): { chips: number; dots: boolean } {
  if (count <= 0) return { chips: 0, dots: false };
  const available = rowHeight - DAY_NUMBER_BLOCK;

  let fitAll = 0;
  while ((fitAll + 1) * CHIP_HEIGHT + fitAll * CHIP_GAP <= available) fitAll++;
  if (count <= fitAll) return { chips: count, dots: false };

  let fitWithDots = 0;
  while ((fitWithDots + 1) * CHIP_HEIGHT + fitWithDots * CHIP_GAP + DOTS_HEIGHT <= available) {
    fitWithDots++;
  }
  return { chips: fitWithDots, dots: true };
}

// ── 캘린더 접기(3단계) ────────────────────────────────────────

export type CalendarMode = 'month' | 'week' | 'hidden';

/**
 * 같은 방향으로 이만큼 움직여야 한 단계 접고 편다(px). 네이티브 `_collapseToggleDelta` 는 12 였는데,
 * 웹에서 손가락이 살짝만 움직여도 캘린더가 접혀 목록이 270px 튀어 올랐다 — 의도한 스크롤일 때만 접는다.
 */
export const COLLAPSE_DELTA = 40;
/** 주간 → 숨김에 필요한 추가 양(px) — 네이티브 `_hideScrollDelta`. */
export const HIDE_DELTA = 160;

/**
 * 사용자가 민 스크롤 한 번(`delta`)을 반영한다. 네이티브 `_handleListScroll` 과 같은 규칙이다.
 * - 맨 위(`atTop`)면 항상 월간으로 되돌린다.
 * - 내리는 중: 월간 → 주간(40px), 주간 → 숨김(추가 160px). 한 번에 한 단계만 간다.
 * - 올리는 중: 숨김에서만 주간으로 되돌린다. 월간까지 펴는 것은 손잡이의 몫이다.
 */
export function collapseStep(
  state: { mode: CalendarMode; acc: number },
  delta: number,
  atTop: boolean,
): { mode: CalendarMode; acc: number } {
  if (atTop) return { mode: 'month', acc: 0 };
  if (delta === 0) return state;

  const down = delta > 0;
  const acc = down === state.acc > 0 ? state.acc + delta : delta;

  if (acc >= COLLAPSE_DELTA) {
    if (state.mode === 'month') return { mode: 'week', acc: 0 };
    if (state.mode === 'week' && acc >= HIDE_DELTA) return { mode: 'hidden', acc: 0 };
    return { mode: state.mode, acc };
  }
  if (acc <= -COLLAPSE_DELTA && state.mode === 'hidden') return { mode: 'week', acc: 0 };
  return { mode: state.mode, acc };
}
