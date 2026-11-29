/**
 * 피드 탭의 뉴스·팬 평점 데이터 소스 경계.
 *
 * **백엔드 설계 전 — 서버 연동 시 이 소스만 교체한다.** spec 은 뉴스 제목·팬 평점과 한줄평을
 * '예시 데이터' 로 구분한다(하이라이트 썸네일만 실데이터 — 그건 `fetchShortsPage` 를 그대로 쓴다).
 * 선수별 뉴스·평점 요약 엔드포인트가 없어 지어내 호출하지 않는다.
 */
export type NewsItem = {
  title: string;
  office: string;
  /** 몇 분 전. Date 가 아니라 숫자로 둬 서버·클라이언트 렌더가 어긋나지 않는다. */
  minutesAgo: number;
};

export type FanRatingBar = { label: string; percent: number };

export type FanReview = { score: number; comment: string; context: string };

export type FanRatingSummary = {
  average: number;
  /** 예: "월즈 3경기" — 범위 설명. */
  scope: string;
  voters: number;
  bars: FanRatingBar[];
  reviews: FanReview[];
  totalReviews: number;
};

export interface FeedSource {
  news(playerId: number, playerName: string): Promise<NewsItem[]>;
  fanRating(playerId: number): Promise<FanRatingSummary | null>;
}

export const mockFeedSource: FeedSource = {
  news: async (_playerId, name) => [
    { title: `T1 ${name}, CFO전 선봉… 내일 MKOI와 2승 걸고 맞대결`, office: '인벤', minutesAgo: 120 },
    { title: `"라인전부터 압도" ${name}, 스위스 스테이지 활약`, office: '디스이즈게임', minutesAgo: 60 * 30 },
  ],
  fanRating: async () => ({
    average: 4.2,
    scope: '월즈 3경기',
    voters: 1920,
    bars: [
      { label: '5점', percent: 52 },
      { label: '4점', percent: 31 },
      { label: '3점 이하', percent: 17 },
    ],
    reviews: [
      { score: 5, comment: '라인전부터 폼이 좋았다. 오늘 경기 최고', context: 'vs CFO · 스위스' },
      { score: 4, comment: '한타 이니시 각 보는 게 좋아졌음', context: 'vs LOS · 스위스' },
    ],
    totalReviews: 214,
  }),
};

export const feedSource: FeedSource = mockFeedSource;
