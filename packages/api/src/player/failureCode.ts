import type { Failure } from '../failure';

/** 선수 페이지 쓰기가 돌려주는 서버 오류 코드. 스펙에 적힌 것만 둔다. */
export type PlayerFailureCode =
  | 'PLAYER_WIKI_CONFLICT'
  | 'PLAYER_FAN_EDIT_BLOCKED'
  | 'PLAYER_INFO_REQUEST_PENDING';

const CODES: readonly PlayerFailureCode[] = [
  'PLAYER_WIKI_CONFLICT',
  'PLAYER_FAN_EDIT_BLOCKED',
  'PLAYER_INFO_REQUEST_PENDING',
];

/**
 * 실패 본문에 든 서버 오류 코드를 찾는다. 403 은 `failure.kind` 가 `unauthorized`(만료)와 같게 오므로
 * `PLAYER_FAN_EDIT_BLOCKED` 는 이걸로 가른다 — 코드가 없으면 null(만료·일반 실패).
 *
 * **본문 형식(JSON 필드 이름)은 실서버로 확인하지 못했다.** 그래서 필드를 읽지 않고 본문 문자열에 코드가
 * 들어 있는지만 본다 — 형식이 `{code}`든 `{error}`든 맞는다.
 */
export function playerFailureCode(failure: Failure): PlayerFailureCode | null {
  const c = failure.cause;
  const text = typeof c === 'string' ? c : c instanceof Error ? c.message : '';
  return CODES.find((code) => text.includes(code)) ?? null;
}
