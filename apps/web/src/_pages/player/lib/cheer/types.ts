/** 선수 응원 탭의 데이터 모양 — 직렬화 가능한 값만(서버 → 클라이언트 경계). */

export type CheerRankRow = { rank: number; nickname: string; count: number; mine: boolean };

export type CheerMessage = {
  id: string;
  nickname: string;
  text: string;
  /** 작성 시각(ISO). 상대 시간("10분 전")은 화면이 `timeAgo` 로 만든다. */
  createdAt: string;
  likes: number;
  /** 내가 쓴 한마디 — ⋯ 메뉴가 신고 대신 삭제를 보인다. */
  mine: boolean;
};

export type CheerData = {
  /** 이번 주 응원 수(상시 응원 + 판이 끝나 적립된 솔랭 응원). */
  weeklyCount: number;
  ranking: CheerRankRow[];
  messages: CheerMessage[];
  /** 한마디 전체 개수(목록은 일부만 올 수 있다). */
  messageTotal: number;
};
