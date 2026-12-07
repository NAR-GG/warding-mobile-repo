import { DEFAULT_UTC_OFFSET_MINUTES, shiftToOffset } from './utcOffset';

/**
 * `YYYY.MM.DD` — Dart 의 `DateFormat('yyyy.MM.dd')` 와 같은 표기다.
 *
 * **기기 시간대(`offsetMinutes`)로 그린다.** 네이티브가 쿠키 `warding_utc_offset` 로 알려 준 값을
 * 서버·클라이언트가 같이 쓰므로 SSR 과 하이드레이션이 어긋나지 않는다(`utcOffset.ts`). 전에는
 * "로컬 필드"(서버 UTC 에서 KST 새벽 글이 전날로 보임) → KST 고정(해외 사용자에게 한국 날짜)을
 * 거쳤다. 호출부가 오프셋을 못 구하는 곳(테스트·구앱)은 기본값 KST 다.
 *
 * 오프셋 하나만 쓰므로 서머타임 경계 앞뒤의 과거 날짜는 1시간 어긋날 수 있다.
 */
export function formatDate(time: Date, offsetMinutes: number = DEFAULT_UTC_OFFSET_MINUTES): string {
  const k = shiftToOffset(time, offsetMinutes);
  const m = String(k.getUTCMonth() + 1).padStart(2, '0');
  const d = String(k.getUTCDate()).padStart(2, '0');
  return `${k.getUTCFullYear()}.${m}.${d}`;
}
