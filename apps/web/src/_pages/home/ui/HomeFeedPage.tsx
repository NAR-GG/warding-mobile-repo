import { dateKeyAt } from '@/shared/lib';
import { readUtcOffset } from '@/shared/lib/index.server';
import { AdBanner } from '@/widgets/cheer-ad-banner';

import { loadHome } from '../api/load';

import { CommunitySection, ReviewSection } from './FeedSections';
import { ContentSection } from './ContentSection';
import { HomeHeader } from './HomeHeader';
import { HomePopups } from './HomePopups';
import { KeepLastOnFailure } from './KeepLastOnFailure';
import { NoticeBanner } from './NoticeBanner';
import { ResumeRefresh } from './ResumeRefresh';
import { SoloSection } from './SoloSection';
import { StandingsSection } from './StandingsSection';
import { TeamLogosProvider } from './TeamBadge';
import { TodayMatches } from './TodayMatches';

type Search = { league?: string };

/**
 * 홈 — Flutter `home_screen.dart` 의 웹 구현.
 *
 * **하단 탭은 네이티브가 그린다**(`webview_tab_screen`) — 웹은 본문만 그린다.
 *
 * 섹션 순서는 네이티브와 같다: 솔랭 → 오늘 경기 → 순위표 → 응원 광고 → 커뮤니티 → 평점 한줄평 →
 * 콘텐츠. 데이터는 섹션마다 따로 받고 **한 섹션이 실패해도 나머지는 그려진다**(`loadHome`).
 * 로그인 상태에서는 캐시하지 않는다 — 구독·솔랭·알림이 사용자마다 다르다.
 *
 * 솔랭 카드(`SoloSection`)는 5초 폴링·응원을 가진 클라이언트 경계다. 진입 팝업
 * (`HomePopups`: 사용 가이드 → 응원 광고)도 클라이언트다 — 노출 이력이 네이티브 저장소에 있다.
 *
 * 앱 복귀(visibilitychange)는 30초 이상 지났을 때만 전체를 다시 그린다(`ResumeRefresh`).
 * 한줄평 타일은 `?highlight=<ratingId>` 로 평점 상세에 가서 그 한줄평으로 스크롤한다.
 *
 * **옮기지 않은 것**: 하단 네비 축소(스크롤 연동 — 네이티브 오버레이라 새 브리지 메시지가
 * 필요하다). 홈 목업(`HOME_MOCKS`)은 의도적으로 옮기지 않았다 — 실데이터만 그린다.
 */
export async function HomeFeedPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const data = await loadHome({ league: sp.league });
  const { now } = data;
  // 순위표의 시즌 연도 — 서버(UTC)의 연도가 아니라 기기 시간대의 연도(연말·연초 9시간 어긋남 방지).
  const year = Number(dateKeyAt(now, await readUtcOffset()).slice(0, 4));

  return (
    <main className="hm">
      <TeamLogosProvider logos={data.teamLogos}>
      <div className="hm-fixed">
        <HomeHeader unreadCount={data.unreadCount} />
        {data.notices.length > 0 ? <NoticeBanner notices={data.notices} /> : null}
      </div>

      <div className="hm-body">
      <SoloSection initial={data.solo} initialNow={now} loggedIn={data.loggedIn} />
      <TodayMatches matches={data.todayMatches} now={now} />
      <StandingsSection standings={data.standings} year={year} />
      <AdBanner ad={data.ads.home} />
      <KeepLastOnFailure failed={data.posts === null}>
        <CommunitySection posts={data.posts ?? []} now={now} />
      </KeepLastOnFailure>
      <ReviewSection reviews={data.reviews} now={now} />
      <ContentSection news={data.news} shorts={data.shorts} now={now} loggedIn={data.loggedIn} />
      </div>

      <HomePopups popupAd={data.ads.popup} />
      <ResumeRefresh />
      </TeamLogosProvider>
    </main>
  );
}
