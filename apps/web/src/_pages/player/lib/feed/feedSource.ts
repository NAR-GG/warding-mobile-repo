import type { PlayerRatings, RatingDistribution } from 'warding-api';

/**
 * 피드 탭의 팬 평점 — **`GET /api/mobile/players/{id}/ratings`(리그·시즌 구분 없는 전체 평점)를 그대로 쓴다.**
 * 선수 단위 요약(평균·참여 수·분포·최신 한줄평 3개)을 서버가 준다(2026-12-08 배포, 월즈 응답의 `rating` 과 같은 모양).
 * 예전에는 이번 월즈 것만 보였다. 그 전에는
 * 최근 평점 목록에서 선수를 찾아 세트 하나의 상세를 쓰고, 없으면 예시 데이터를 그렸다 — 서비스 화면에
 * 지어낸 값이 나가지 않도록 그 폴백을 없앴다. **평점이 하나도 없으면 null 이고 화면이 섹션을 숨긴다.**
 *
 * 뉴스는 이 파일의 몫이 아니다 — 선수 단위 뉴스 엔드포인트가 없어 홈 뉴스의 제목에서 선수 이름을 찾는다(`FeedTab`).
 */

/** 한줄평 한 건. **서버가 작성자(닉네임·프로필)를 주지 않는다** — 대신 그 세트의 스테이지·상대를 준다. */
export type FanReview = {
  ratingId: number;
  rating: number;
  comment: string | null;
  /** 작성자 자리에 그리는 줄 — "LCK · 1주 차 · vs T1"(리그·스테이지·상대). 모두 없으면 null(화면이 기본 이름을 쓴다). */
  label: string | null;
  createdAt: Date | null;
};

export type FanRating = {
  average: number;
  /** 평점을 남긴 사람 수. */
  voters: number;
  /** 5점 → 1점. */
  distribution: RatingDistribution[];
  /** 최신 한줄평(최대 3). */
  reviews: FanReview[];
  /** 한줄평 전체 수. */
  totalReviews: number;
  /** 가장 최근 한줄평의 세트 평점 상세 링크. 한줄평이 없으면 null. */
  detail: { gameId: string; participantId: number } | null;
};

/** 평점이 없으면(참여 0) null — 0점짜리 빈 분포를 그리지 않는다. */
export function toFanRating(r: PlayerRatings | null): FanRating | null {
  if (r === null || r.count <= 0) return null;
  const reviews: FanReview[] = r.reviews.slice(0, 3).map((v) => ({
    ratingId: v.ratingId,
    rating: v.rating,
    comment: v.comment,
    label:
      [v.leagueName ?? '', v.stage ?? '', v.opponentTeamCode !== null && v.opponentTeamCode !== '' ? `vs ${v.opponentTeamCode}` : '']
        .filter((x) => x !== '')
        .join(' · ') || null,
    createdAt: v.createdAt,
  }));
  const linked = r.reviews.find((v) => v.gameId !== '' && v.participantId !== null);
  return {
    average: r.average,
    voters: r.count,
    distribution: r.distribution,
    reviews,
    totalReviews: r.reviewCount,
    detail: linked === undefined || linked.participantId === null ? null : { gameId: linked.gameId, participantId: linked.participantId },
  };
}
