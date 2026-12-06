/**
 * 기기 UTC 오프셋(분) 검증 — 일정 API 의 `utcOffset` 쿼리와 웹 `shared/lib/time` 이 **같은 규칙**을 쓰도록
 * 한 곳에 둔다. 값은 쿠키(`warding_utc_offset`)에서 오므로 **신뢰할 수 없는 입력**이다 — 정수이고
 * 실제 시간대 범위 안이며 15분 배수일 때만 쓰고, 아니면 KST 로 본다. 쿼리에는 이 함수를 거친 정수만 이어 붙인다.
 */

/** 오프셋을 못 구하거나 이상할 때의 기본값 — KST. */
export const DEFAULT_UTC_OFFSET_MINUTES = 540;

/** 실제 시간대 범위(UTC-12:00 ~ UTC+14:00). */
export const MIN_UTC_OFFSET_MINUTES = -720;
export const MAX_UTC_OFFSET_MINUTES = 840;

/** 실제 시간대 오프셋은 전부 15분 배수(네팔 +345, 채텀 +765). 캐시 키 종류도 이 규칙으로 최대 105종이 된다. */
export const UTC_OFFSET_STEP_MINUTES = 15;

export function normalizeUtcOffset(minutes: unknown): number {
  return typeof minutes === 'number' &&
    Number.isInteger(minutes) &&
    minutes >= MIN_UTC_OFFSET_MINUTES &&
    minutes <= MAX_UTC_OFFSET_MINUTES &&
    minutes % UTC_OFFSET_STEP_MINUTES === 0
    ? minutes + 0 // `-0` → `0`
    : DEFAULT_UTC_OFFSET_MINUTES;
}
