/** 선수 응원 탭의 데이터 모양 — 직렬화 가능한 값만(서버 → 클라이언트 경계). */

export type CheerRankRow = {
  rank: number;
  /** 서버가 이름을 안 주면 빈 문자열 — 화면이 기본 이름을 그린다. */
  nickname: string;
  count: number;
  mine: boolean;
};

export type CheerMessage = {
  id: number;
  nickname: string;
  /** 프로필 사진(절대 URL). 없으면 null — 화면이 기본 실루엣을 그린다. */
  avatarUrl: string | null;
  text: string;
  /** 작성 시각(ISO). 상대 시간("10분 전")은 화면이 `timeAgo` 로 만든다. 시각을 못 읽었으면 null. */
  createdAt: string | null;
  likes: number;
  /** 내가 공감을 눌렀다 — 서버가 준 값이다(`likedByMe`). */
  liked: boolean;
  /** 내가 쓴 한마디 — ⋯ 메뉴가 신고 대신 삭제를 보인다. */
  mine: boolean;
};

export type CheerData = {
  /** 이번 주 응원 수(상시 응원 + 판이 끝나 적립된 솔랭 응원). 히어로의 "이번 주 응원 N" 과 같은 값이다. */
  weeklyCount: number;
  /** 서버가 주는 상위 3명 + (3위 밖이면) 내 줄. 비었으면 랭킹 영역을 그리지 않는다. */
  ranking: CheerRankRow[];
  messages: CheerMessage[];
  /** 한마디 전체 개수(목록은 일부만 올 수 있다). */
  messageTotal: number;
  /** 다음 페이지 커서. 마지막이면 null. */
  nextCursor: number | null;
};
