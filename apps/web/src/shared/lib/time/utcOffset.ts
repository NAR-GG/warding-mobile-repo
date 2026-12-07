import {
  DEFAULT_UTC_OFFSET_MINUTES,
  MAX_UTC_OFFSET_MINUTES,
  MIN_UTC_OFFSET_MINUTES,
  normalizeUtcOffset,
} from 'warding-api';

/**
 * 기기 시간대 — 웹은 SSR 이라 브라우저 시간대를 모르고(서버는 UTC) 클라이언트 렌더는 기기 시간대를
 * 쓰면 둘이 어긋난다. 그래서 **네이티브가 기기 UTC 오프셋(분)을 쿠키로 심고**, 서버가 그 값으로
 * 날짜·시각을 그리고, 클라이언트 컴포넌트는 같은 값을 Provider 로 받아 같은 문자열을 낸다.
 *
 * `UTC_OFFSET_COOKIE` 는 Dart `kUtcOffsetCookieName`(`bridge_protocol.dart`)과 짝이다(코드 생성이 없다).
 * 값은 `DateTime.now().timeZoneOffset.inMinutes` — KST `540`, 미국 서부 겨울 `-480`, 네팔 `345`.
 *
 * **한계**: 오프셋 하나만 보내므로 서머타임 경계 앞뒤의 과거·미래 날짜는 1시간 어긋날 수 있다
 * (네이티브 일정 API 의 `utcOffset` 와 같은 한계). 쿠키가 없거나 값이 이상하면 KST(540)로 본다.
 */
export const UTC_OFFSET_COOKIE = 'warding_utc_offset';

// 검증 규칙(기본값·범위)은 일정 API 의 `utcOffset` 쿼리와 같아야 해서 `packages/api` 에 한 벌만 둔다.
export { DEFAULT_UTC_OFFSET_MINUTES, MAX_UTC_OFFSET_MINUTES, MIN_UTC_OFFSET_MINUTES, normalizeUtcOffset };

/**
 * 쿠키 값 → 오프셋(분). **쿠키는 신뢰할 수 없는 입력이다** — 정수 문자열이고 범위 안일 때만 받고,
 * 아니면 KST. 공백·소수·`540abc`·`+540`·지수 표기·빈 값은 모두 거부한다(`Number()` 의 관대한 해석을 쓰지 않는다).
 */
export function parseUtcOffset(raw: string | null | undefined): number {
  if (typeof raw !== 'string' || !/^-?\d{1,4}$/.test(raw)) return DEFAULT_UTC_OFFSET_MINUTES;
  return normalizeUtcOffset(Number(raw));
}

const pad = (n: number) => String(n).padStart(2, '0');

/** UTC 필드가 해당 오프셋의 **벽시계 시각**을 가리키도록 옮긴 `Date`. 읽을 때는 항상 `getUTC*` 를 쓴다. */
export const shiftToOffset = (time: Date, offsetMinutes: number): Date =>
  new Date(time.getTime() + normalizeUtcOffset(offsetMinutes) * 60_000);

/** 오프셋 기준 `YYYY-MM-DD`. */
export function dateKeyAt(time: Date, offsetMinutes: number): string {
  const k = shiftToOffset(time, offsetMinutes);
  return `${k.getUTCFullYear()}-${pad(k.getUTCMonth() + 1)}-${pad(k.getUTCDate())}`;
}

/** 오프셋 기준 `HH:mm`. */
export function timeKeyAt(time: Date, offsetMinutes: number): string {
  const k = shiftToOffset(time, offsetMinutes);
  return `${pad(k.getUTCHours())}:${pad(k.getUTCMinutes())}`;
}

/** 두 시각이 오프셋 기준으로 같은 날인가. */
export const isSameDayAt = (a: Date, b: Date, offsetMinutes: number): boolean =>
  dateKeyAt(a, offsetMinutes) === dateKeyAt(b, offsetMinutes);
