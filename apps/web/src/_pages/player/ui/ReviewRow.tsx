import { useTranslations } from 'next-intl';
import type { PlayerReview } from 'warding-api';
import { StarRating } from 'warding-ui';

import { WebLink } from '@/shared/ui';

/**
 * 한줄평 한 줄. 훅이 없어 서버·클라이언트 어디서든 쓴다(무한 스크롤이 클라이언트에서
 * 이어 붙인다). 게임·참가자 id 가 있으면 그 선수 평점 화면으로 가는 링크다 —
 * 웹 안의 이동이라 브리지를 거치지 않는다(Dart `canOpen`).
 */
export function ReviewRow({ review: r }: { review: PlayerReview }) {
  const t = useTranslations('player');
  const meta = [
    r.opponentTeamCode !== '' ? `vs ${r.opponentTeamCode}` : null,
    r.stage !== '' ? r.stage : null,
  ]
    .filter((x): x is string => x !== null)
    .join(' · ');

  const body = (
    <>
      <div className="pl-review__top">
        <StarRating rating={r.rating} starSize={14} label={t('ratingPoints', { rating: r.rating })} />
        {meta !== '' ? <span className="pl-review__meta">{meta}</span> : null}
      </div>
      {r.comment !== '' ? <p className="pl-review__comment">{r.comment}</p> : null}
    </>
  );

  return r.gameId !== null && r.gameId !== '' && r.participantId !== null ? (
    <WebLink
      href={`/rating/${encodeURIComponent(r.gameId)}/${r.participantId}${r.ratingId !== null ? `?highlight=${encodeURIComponent(String(r.ratingId))}` : ''}`}
      className="pl-review"
    >
      {body}
    </WebLink>
  ) : (
    <div className="pl-review">{body}</div>
  );
}
