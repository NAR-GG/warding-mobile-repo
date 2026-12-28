import type { DraftErrorCode } from './api';

/**
 * 채팅 수정 요청의 상태 기계.
 *
 * `loading`·`error`·`resumable` 을 따로 두면 "수정 중이면서 실패 표시" 같은 불가능한 조합이 생기므로,
 * 서로 배타적인 단계는 하나의 `status` 로 두고(현재 상태 + 이벤트 → 다음 상태), 단계에 딸린 데이터만 곁에 둔다.
 * 현재 상태에서 허용되지 않는 이벤트는 무시한다(예: 요청하지 않았는데 도착한 성공).
 */
export type RevisionStatus = 'idle' | 'sending' | 'generating' | 'reconnecting' | 'failed';

/** 서버가 요청을 받았는데 결과만 못 받았을 때, 새 요청 없이 같은 작업의 결과만 다시 확인하기 위한 값. */
export type Resumable = { jobId: string; instruction: string; revisionNo: number };

export type RevisionState = {
  status: RevisionStatus;
  /** `failed` 일 때만 있다. */
  error: DraftErrorCode | null;
  /** `failed` 이면서 이어서 확인할 수 있을 때만 있다. */
  resume: Resumable | null;
};

export type RevisionEvent =
  | { type: 'SUBMIT' }
  /** 서버가 요청을 받았거나 결과 조회가 정상으로 돌아왔다. */
  | { type: 'SERVER_OK' }
  /** 결과 조회가 일시적으로 흔들린다(네트워크·5xx). */
  | { type: 'SERVER_FLAKY' }
  | { type: 'SUCCEEDED' }
  | { type: 'FAILED'; code: DraftErrorCode; resume?: Resumable }
  | { type: 'RESUME' }
  | { type: 'CANCEL' };

export const initialRevisionState: RevisionState = { status: 'idle', error: null, resume: null };

export type RevisingStatus = 'sending' | 'generating' | 'reconnecting';

export const isRevising = (status: RevisionStatus): status is RevisingStatus =>
  status === 'sending' || status === 'generating' || status === 'reconnecting';

export function revisionReducer(state: RevisionState, event: RevisionEvent): RevisionState {
  const { status } = state;
  switch (event.type) {
    case 'SUBMIT':
      return status === 'idle' || status === 'failed' ? { status: 'sending', error: null, resume: null } : state;
    case 'SERVER_OK':
      return status === 'sending' || status === 'reconnecting' ? { ...state, status: 'generating' } : state;
    case 'SERVER_FLAKY':
      return status === 'generating' || status === 'reconnecting' ? { ...state, status: 'reconnecting' } : state;
    case 'SUCCEEDED':
      return status === 'generating' || status === 'reconnecting' ? initialRevisionState : state;
    case 'FAILED':
      return isRevising(status) || status === 'idle'
        ? { status: 'failed', error: event.code, resume: event.resume ?? null }
        : state;
    case 'RESUME':
      return status === 'failed' && state.resume ? { status: 'reconnecting', error: null, resume: state.resume } : state;
    case 'CANCEL':
      return isRevising(status) ? initialRevisionState : state;
  }
}
