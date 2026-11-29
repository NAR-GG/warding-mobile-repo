import { useTranslations } from 'next-intl';

import type { FanRatingSummary } from '../../lib/feed/feedSource';
import { formatCount } from '../../lib/format';

/** 팬 평점 카드 — 평균·분포 막대·한줄평 두 건(예시 데이터 — `lib/feed/feedSource`). */
export function FanRatingCard({ rating }: { rating: FanRatingSummary }) {
  const t = useTranslations('player');
  return (
    <>
      <div className="pl-card pl-feed__rating">
        <div className="pl-feed__rtg">
          <div className="pl-feed__avg">
            <strong>{rating.average.toFixed(1)}</strong>
            <span>/ 5</span>
          </div>
          <div className="pl-feed__bars">
            {rating.bars.map((b) => (
              <div key={b.label} className="pl-feed__bar">
                <span>{b.label}</span>
                <i>
                  <b style={{ width: `${b.percent}%` }} />
                </i>
                <em>{b.percent}%</em>
              </div>
            ))}
          </div>
        </div>
        {rating.reviews.map((r) => (
          <div key={r.comment} className="pl-feed__rv">
            <span className="pl-feed__score">{r.score.toFixed(1)}</span>
            <div>
              <p>{r.comment}</p>
              <small>{r.context}</small>
            </div>
          </div>
        ))}
      </div>
      <p className="pl-feed__more">{t('feedReviewsAll', { count: formatCount(rating.totalReviews) })}</p>
    </>
  );
}
