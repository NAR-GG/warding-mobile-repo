/**
 * 선수 페이지 팬 위키의 도메인 모델.
 *
 * 기획: warding-docs `features/player-page/spec.md` — 서술은 로그인 회원이 즉시 고치고
 * **삭제만 검수**한다. 기본 정보는 잠그고 신청으로만 바꾼다.
 * 이 모델은 서버 응답 그대로가 아니라 **화면이 필요한 모양**이다 — 서버 응답과의 변환은 `fromApi.ts` 가 한다.
 */

/** 문단 하나. `deleted` 는 "삭제 검토 중" — 지워 달라는 요청이 저장돼 운영진 검수를 기다리는 상태다. */
export type WikiParagraph = { id: string; text: string; deleted: boolean };

/** 섹션. `base` 는 기본 섹션(커리어·플레이스타일·에피소드)이라 지울 수 없다. `gone` 은 섹션 삭제 검토 중. */
export type WikiSection = {
  id: string;
  title: string;
  base: boolean;
  gone: boolean;
  paragraphs: WikiParagraph[];
};

/** 이력 한 줄에서 펼쳐 보이는 바뀐 내용. */
export type WikiDiffLine = { kind: 'add' | 'rm'; text: string };

export type WikiRevision = {
  id: string;
  nick: string;
  /** 몇 분 전인지. 0 이면 방금. */
  minutesAgo: number;
  summary: string;
  added: number;
  removed: number;
  /** 이 수정에 삭제 요청이 들어 있어 검토 중이다. */
  pending: boolean;
  /** 신고가 확정돼 되돌려진 수정 — 흐리게 그리고 신고 버튼을 없앤다. */
  reverted: boolean;
  mine: boolean;
  /**
   * 펼쳤을 때 보이는 바뀐 문단. **`null` 은 아직 안 불러왔다**는 뜻이다(목록 응답에는 본문이 없고
   * 펼칠 때 `GET .../wiki/revisions/{id}` 로 받는다). 빈 배열은 불러왔는데 보일 게 없다.
   */
  lines: WikiDiffLine[] | null;
  /** 신고 확정으로 본문이 가려졌다(`hidden`) — 펼쳐도 내용을 그리지 않는다. 불러오기 전에는 false. */
  hidden: boolean;
  /** 내가 이미 신고했다(서버 `reportedByMe`). */
  reportedByMe: boolean;
};

/** 잠금 필드 — 본명·생년월일·국적·출신지·소속. */
export const INFO_FIELDS = ['realName', 'birth', 'nationality', 'hometown', 'team'] as const;
export type InfoField = (typeof INFO_FIELDS)[number];

/** 값이 없으면 `null`(화면은 "-"). `pending` 은 수정 신청이 검토 중이라 새 신청을 막는다. */
export type InfoRow = { field: InfoField; value: string | null; pending: boolean };

export type WikiData = {
  info: InfoRow[];
  sections: WikiSection[];
  /** 최신순. 앞쪽 일부만 들어 있고 나머지는 `revisionTotal` 로 센다. */
  revisions: WikiRevision[];
  revisionTotal: number;
  lastEdit: { nick: string; minutesAgo: number } | null;
  /** 신고 확정 2회 누적으로 편집이 막힌 사용자(⑨). */
  editBlocked: boolean;
  /** 저장 때 `baseVersion` 으로 돌려보내는 서버 값 — 그 사이 누가 저장하면 409. */
  version: number;
  /** 이력 다음 페이지 커서. 마지막이면 null. */
  nextCursor: number | null;
};

/** 편집 화면의 임시 문단. `saved` 는 이미 위키에 있던 것, `remove` 는 이번에 지우기로 표시한 것. */
export type DraftParagraph = {
  id: string;
  text: string;
  original: string;
  saved: boolean;
  locked: boolean;
  remove: boolean;
};

export type DraftSection = {
  id: string;
  title: string;
  base: boolean;
  saved: boolean;
  locked: boolean;
  remove: boolean;
  paragraphs: DraftParagraph[];
};
