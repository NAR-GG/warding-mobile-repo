import { getTranslations } from 'next-intl/server';
import { fetchHomeNews, fetchShortsPage } from 'warding-api/server';

import { NewsList } from '@/widgets/news-list';

import { SectionTitle } from '../parts';
import { readAuthToken } from '@/shared/auth/index.server';

import { loadRatings } from '../../api/ratingsLoad';
import { toFanRating } from '../../lib/feed/feedSource';
import { SHORTS_FETCH_SIZE } from '../../lib/feed/shortsRoute';
import { formatCount } from '../../lib/format';
import { readUtcOffset } from '@/shared/lib/index.server';

import { FanRating } from '../feed/FanRating';
import { HighlightRow } from '../feed/HighlightRow';

/**
 * 피드 탭 — 하이라이트(쇼츠)·뉴스·팬 평점. 세 줄 모두 **앱의 기존 공용 UI**(`widgets/shorts-rail`·`news-list`·
 * `rating-distribution`·`review-list`)로 그린다.
 *
 * **서버 컴포넌트**. 데이터는 전부 실데이터다 —
 * - 하이라이트: `GET /api/story/videos`(무인증, 그 선수 팀 채널).
 * - 뉴스: 홈 뉴스(`GET /api/home/news`)의 제목에서 **선수 이름이 들어간 기사만** 거른다(선수 단위 뉴스 API 가 없다).
 *   일치가 없으면 섹션을 숨긴다.
 * - 팬 평점: `GET /api/mobile/players/{id}/ratings`(리그·시즌 구분 없는 전체 평균·분포·최신 한줄평 3개).
 *   **예시 데이터를 쓰지 않는다** — 평점이 하나도 없으면 섹션을 숨긴다.
 * 한 줄이 실패해도 나머지는 그린다. 카드 클릭이 필요한 쇼츠 줄만 클라이언트 경계다.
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
  const utcOffset = await readUtcOffset();
  const token = await readAuthToken();
  const [shorts, newsAll, ratings] = await Promise.all([
    fetchShortsPage({ size: SHORTS_FETCH_SIZE, ...(teamCode !== '' ? { teamCode } : {}) }, { revalidate: 60 }),
    fetchHomeNews({ revalidate: 300 }),
    loadRatings(playerId, token),
  ]);
  const rating = toFanRating(ratings.ok ? ratings.value : null);
  const videos = shorts.ok ? shorts.value.videos : [];
  const name = playerName.trim().toLowerCase();
  const news = newsAll.ok && name !== '' ? newsAll.value.filter((a) => a.title.toLowerCase().includes(name)) : [];

  return (
    <div className="pl-feed">
      <SectionTitle title={t('feedHighlights')} />
      {videos.length > 0 ? (
        <HighlightRow videos={videos} teamCode={teamCode} />
      ) : (
        <p className="pl-empty">{t('feedHighlightsEmpty')}</p>
      )}

      {news.length > 0 ? (
        <>
          <SectionTitle title={t('feedNews')} />
          <div className="pl-bleed">
            <NewsList articles={news} now={now} />
          </div>
        </>
      ) : null}

      <SectionTitle
        title={t('feedFanRating')}
        sub={rating !== null ? `${t('feedAllMatches')} · ${t('feedVoters', { count: formatCount(rating.voters) })}` : undefined}
      />
      {rating !== null ? (
        <FanRating rating={rating} utcOffset={utcOffset} />
      ) : (
        <p className="pl-empty">{t('feedFanRatingEmpty')}</p>
      )}
    </div>
  );
}
