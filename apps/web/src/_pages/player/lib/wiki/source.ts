import type { InfoField, WikiData, WikiSection } from './types';

/**
 * 팬 위키 **읽기** 데이터 소스 경계.
 *
 * **백엔드 설계 전 — 서버 연동 시 이 소스만 교체한다.** UI 는 `wikiSource.load` 의 결과만 본다.
 * 지금 구현은 [mockWikiSource](./mock.ts) 이고, 위키 서술·이력 닉네임은 spec 이 "예시 데이터" 로
 * 분류한 값이다.
 */
export interface WikiSource {
  /**
   * `team` 은 이미 있는 `GET /api/mobile/players/{id}` 의 실데이터(소속·포지션 한 줄)다 — 기본 정보 중
   * 소속만 서버에 값이 있어 호출하는 쪽이 넘긴다.
   */
  load(playerId: number, context: { team: string | null }): Promise<WikiData>;
}

/**
 * 팬 위키 **쓰기** 경계 — 저장·정보 수정 신청·이력 신고.
 *
 * **백엔드 설계 전 — 서버로 아무것도 보내지 않는다.** 화면은 호출 뒤 자기 상태만 바꾼다. 서버가
 * 생기면 이 구현만 실제 호출로 바꾸고, 실패는 `Promise` 거절로 올려 화면이 되돌린다.
 */
export interface WikiWriter {
  /**
   * 편집 저장. `sections` 는 저장 뒤의 **전체 본문**(순서·"삭제 검토 중" 표시 포함)이고 나머지는 이력 한 줄을
   * 만드는 값이다 — 서버가 패치를 원하면 이전 본문과의 차이는 그쪽에서 계산한다.
   */
  saveEdit(
    playerId: number,
    change: { summary: string; sections: readonly WikiSection[]; added: number; removed: number; pending: boolean },
  ): Promise<void>;
  requestInfoChange(
    playerId: number,
    request: { field: InfoField; proposed: string; evidenceUrl: string; memo: string },
  ): Promise<void>;
  reportRevision(playerId: number, revisionId: string, reason: string, detail?: string): Promise<void>;
}
