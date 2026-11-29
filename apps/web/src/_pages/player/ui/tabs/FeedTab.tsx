import { getTranslations } from 'next-intl/server';
import { fetchShortsPage } from 'warding-api/server';

import { SectionTitle } from '../parts';
import { feedSource } from '../../lib/feed/feedSource';
import { SHORTS_FETCH_SIZE } from '../../lib/feed/shortsRoute';
import { agoLabel, formatCount } from '../../lib/format';
import { FanRatingCard } from '../feed/FanRatingCard';
import { HighlightRow } from '../feed/HighlightRow';

/**
 * 피드 탭 — 하이라이트(쇼츠)·뉴스·팬 평점.
 *
 * **서버 컴포넌트**: 하이라이트는 실데이터(`GET /api/story/videos` — 무인증, 그 선수 팀 채널),
 * 뉴스·팬 평점은 예시 데이터라 `lib/feed/feedSource` 경계를 거친다(서버 연동 시 그 소스만 교체).
 * 하이라이트가 실패해도 나머지는 그린다. 카드 클릭이 필요한 쇼츠 줄만 클라이언트 경계다.
 */
export async function FeedTab({
  playerId,
  playerName,
  teamCode,
  now,
}: {
  playerId: number;
  playerName: string;
  teamCode: string;
  now: Date;
}) {
  const t = await getTranslations('player');
  const [shorts, news, rating] = await Promise.all([
    fetchShortsPage({ size: SHORTS_FETCH_SIZE, ...(teamCode !== '' ? { teamCode } : {}) }, { revalidate: 60 }),
    feedSource.news(playerId, playerName),
    feedSource.fanRating(playerId),
  ]);
  const videos = shorts.ok ? shorts.value.videos : [];

  return (
    <div className="pl-feed">
      {videos.length > 0 ? (
        <>
          <SectionTitle title={t('feedHighlights')} />
          <HighlightRow videos={videos} teamCode={teamCode} />
        </>
      ) : null}

      {news.length > 0 ? (
        <>
          <SectionTitle title={t('feedNews')} />
          {news.map((n) => (
            <div key={n.title} className="pl-card pl-feed__news">
              <span className="pl-feed__thumb" aria-hidden="true" />
              <p>
                {n.title}
                <small>
                  {n.office} · {agoLabel(new Date(now.getTime() - n.minutesAgo * 60_000), now, t)}
                </small>
              </p>
            </div>
          ))}
        </>
      ) : null}

      {rating !== null ? (
        <>
          <SectionTitle
            title={t('feedFanRating')}
            sub={`${rating.scope} · ${t('feedVoters', { count: formatCount(rating.voters) })}`}
          />
          <FanRatingCard rating={rating} />
        </>
      ) : null}
    </div>
  );
}
