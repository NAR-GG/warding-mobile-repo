import { playerFailureCode, type Failure } from 'warding-api';

/**
 * 응원 쓰기 결과 — 서버 액션이 클라이언트로 돌려준다(직렬화 가능한 값만).
 *
 * **로그인 필요·편집 차단·속도 제한·일반 실패를 가른다.** 서버는 403 을 만료와 편집 차단에 같이 쓰고
 * (`failure.kind` 는 둘 다 `unauthorized`), 응답 본문의 코드로만 구분된다 — 그래서 차단을 **먼저** 본다.
 */
export type CheerWrite<T = void> =
  | { kind: 'ok'; value: T }
  | { kind: 'unauthorized' }
  | { kind: 'blocked' }
  | { kind: 'rateLimited' }
  | { kind: 'failed' };

export function toCheerWrite<T, U>(
  r: { ok: true; value: T } | { ok: false; failure: Failure },
  map: (value: T) => U,
): CheerWrite<U> {
  if (r.ok) return { kind: 'ok', value: map(r.value) };
  const f = r.failure;
  if (playerFailureCode(f) === 'PLAYER_FAN_EDIT_BLOCKED') return { kind: 'blocked' };
  if (f.kind === 'unauthorized') return { kind: 'unauthorized' };
  if (f.kind === 'server' && f.statusCode === 429) return { kind: 'rateLimited' };
  return { kind: 'failed' };
}
