/** 홈 뉴스 한 건. `GET /api/home/news` 는 배열이다. */
export type NewsArticle = {
  title: string;
  /** 언론사. */
  office: string;
  createdAt: Date | null;
  thumbnailUrl: string | null;
  /** 누르면 여는 기사 주소. 없으면 누를 수 없다. */
  postUrl: string | null;
};
