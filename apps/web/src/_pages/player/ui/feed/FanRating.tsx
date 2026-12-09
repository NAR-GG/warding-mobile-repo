import { useTranslations } from 'next-intl';
import { Avatar } from '@/widgets/review-card';
import { RatingDistribution } from '@/widgets/rating-distribution';
import { ReviewSection, ReviewTile } from '@/widgets/review-list';
import { timeAgoLocalized } from '@/shared/lib';
import { WebLink } from '@/shared/web-link';

import type { FanRating as Rating } from '../../lib/feed/feedSource';
import { formatCount } from '../../lib/format';

/**
 * 팬 평점 — **평점 상세 화면의 공용 UI 를 그대로 쓴다**: 평균·분포(`widgets/rating-distribution`), 한줄평 타일
 * (`widgets/review-list`). 두 UI 는 자기 좌우 20 거터를 가지므로 `.pl-bleed` 로 본문 거터를 걷어 평점 화면과
 * 같은 폭으로 그린다. 한줄평 전체 보기는 가장 최근 한줄평의 세트 평점 상세로 간다(한줄평이 없으면 링크 없이 개수만).
 * 서버가 한줄평 작성자를 주지 않아 닉네임 자리에는 그 세트의 스테이지·상대를 그린다.
 */
export function FanRating({ rating, utcOffset }: { rating: Rating; utcOffset?: number }) {
  const t = useTranslations('player');
  const tr = useTranslations('playerRating');
  const tc = useTranslations('playerCheer');
  const all = t('feedReviewsAll', { count: formatCount(rating.totalReviews) });
  return (
    <div className="pl-bleed">
      <RatingDistribution rating={rating.average} raterCount={rating.voters} distribution={rating.distribution} />
      <ReviewSection title={tr('sectionTitle')} countLabel="" hideHeader empty={rating.reviews.length === 0 ? tr('noReviews') : null}>
        {rating.reviews.map((r) => (
          <ReviewTile
            key={r.ratingId}
            nickname={r.label ?? tc('anonymous')}
            avatar={<Avatar url={null} size={32} />}
            time={r.createdAt ? { iso: r.createdAt.toISOString(), label: timeAgoLocalized(r.createdAt, tr, undefined, utcOffset) } : null}
            rating={r.rating}
            starLabel={tr('starLabel', { rating: r.rating })}
            text={r.comment}
          />
        ))}
      </ReviewSection>
      {rating.detail !== null ? (
        <WebLink
          className="pl-feed__more"
          href={`/rating/${encodeURIComponent(rating.detail.gameId)}/${rating.detail.participantId}`}
        >
          {all}
        </WebLink>
      ) : (
        <p className="pl-feed__more">{all}</p>
      )}
    </div>
  );
}
