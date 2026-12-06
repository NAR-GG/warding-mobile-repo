import { getTranslations } from 'next-intl/server';
import { hasMore } from 'warding-api';
import { fetchMyRatings } from 'warding-api/server';

import { AuthRecover } from '@/shared/auth';
import { readAuthToken } from '@/shared/auth/index.server';
import { ReviewCard } from '@/widgets/review-card';

import { readUtcOffset } from '@/shared/lib/index.server';

import { dateKey, groupByDate } from '../lib/groupByDate';
import { LoadMoreReviews } from './LoadMoreReviews';
import { MyReviewHeader } from './MyReviewHeader';

/**
 * 마이페이지 "내 리뷰/평점" — 아홉 번째 웹뷰 전환 화면.
 *
 * **로그인 필수다**(실측 2026-11-23, 무인증 401). 네이티브가 쿠키를 심고
 * 나서 로드하므로 정상 경로에서는 토큰이 늘 있지만, 만료된 채 들어올 수
 * 있어 안내를 그린다.
 *
 * **캐시하지 않는다.** 사용자마다 다른 목록이라 공유 캐시에 담으면 남의
 * 평가가 보인다(내 활동과 같은 이유).
 *
 * **항목의 '리뷰보기' 가 선수 평점으로 가는데 그것도 웹이다** — 브리지를
 * 거치지 않고 `<Link>` 로 이어진다. 네이티브는 `PlayerRatingScreen` 에
 * 인자를 8개 넘겨야 했는데, 웹은 URL 두 조각(`gameId`·`participantId`)이면
 * 상세가 나머지를 스스로 받는다.
 *
 * **무한 스크롤이 있다.** 첫 페이지(20건)는 SSR 로 그리고, 바닥 근처에 닿으면 다음 쪽을
 * 서버 액션으로 이어 받는다(`LoadMoreReviews` — `LoadMoreActivity` 와 같은 구조이되 커서가
 * 아니라 `page` 다). 이어 받은 쪽의 첫 날짜가 앞 쪽의 마지막 날짜와 같으면 헤더를 합친다.
 */
export async function MyReviewPage() {
  const t = await getTranslations('myReview');
  const token = await readAuthToken();

  if (token === null) {
    return (
      <>
        <MyReviewHeader />
        <AuthRecover reason="missing">
          <p className="activity-empty">{t('loginRequired')}</p>
        </AuthRecover>
      </>
    );
  }

  const result = await fetchMyRatings({}, { token, cache: 'no-store' });

  if (!result.ok) {
    const { kind } = result.failure;
    const message =
      kind === 'unauthorized'
        ? t('loginRequired')
        : kind === 'network'
          ? t('unstable')
          : t('loadFailed');
    return (
      <>
        <MyReviewHeader />
        {kind === 'unauthorized' ? (
          <AuthRecover reason="rejected">
            <p className="activity-empty">{message}</p>
          </AuthRecover>
        ) : (
          <p className="activity-empty">{message}</p>
        )}
      </>
    );
  }

  const { ratings, totalElements } = result.value;
  const utcOffset = await readUtcOffset();
  const groups = groupByDate(ratings, utcOffset);

  return (
    <>
      <MyReviewHeader />

      {/* 누적 건수. 숫자만 그라데이션이다 — Dart 의 `ShaderMask` 자리다. */}
      <div className="review-count">
        <span className="review-count__label">{t('countLabel')}</span>
        <span className="review-count__value">{t('countValue', { count: totalElements })}</span>
      </div>

      {/* 네이티브는 평가가 없으면 아무것도 그리지 않는다(빈 안내 문구 없음). */}
      {[...groups].map(([date, items]) => (
        <section key={date} className="review-group">
          <h2 className="review-date">{date}</h2>
          <ul className="review-list">
            {items.map((item) => (
              <ReviewCard key={item.ratingId} item={item} utcOffset={utcOffset} />
            ))}
          </ul>
        </section>
      ))}

      {/* 다음 쪽 — 바닥 근처에서 자동으로 이어 받는다(Dart `loadMore`). */}
      {hasMore(result.value) ? (
        <LoadMoreReviews lastDate={ratings.length === 0 ? null : dateKey(ratings[ratings.length - 1]!.createdAt, utcOffset)} />
      ) : null}
      <div className="review-end" aria-hidden="true" />
    </>
  );
}
