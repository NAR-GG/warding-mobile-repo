import { AdBanner } from '@/widgets/cheer-ad-banner';

import { loadHome } from '../api/load';

import { CommunitySection, ReviewSection } from './FeedSections';
import { ContentSection } from './ContentSection';
import { HomeHeader } from './HomeHeader';
import { HomePopups } from './HomePopups';
import { NoticeBanner } from './NoticeBanner';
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
 * 솔랭 카드(`SoloSection`)는 5초 폴링·응원·월즈 블록을 가진 클라이언트 경계다. 진입 팝업
 * (`HomePopups`: 사용 가이드 → 응원 광고)도 클라이언트다 — 노출 이력이 네이티브 저장소에 있다.
 *
 * **옮기지 않은 것**: 앱 복귀 시 전체 자동 새로고침(솔랭만 폴링한다 — 나머지는 다시 열 때
 * 서버가 새로 그린다)·평점 한줄평 강조 이동·하단 네비 축소(스크롤 연동). 홈 목업(`HOME_MOCKS`)은
 * 의도적으로 옮기지 않았다 — 실데이터만 그린다.
 */
export async function HomeFeedPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const data = await loadHome({ league: sp.league });
  const { now } = data;

  return (
    <main className="hm">
      <TeamLogosProvider logos={data.teamLogos}>
      <HomeHeader unreadCount={data.unreadCount} />
      {data.notice !== null ? <NoticeBanner id={data.notice.id} title={data.notice.title} /> : null}

      <SoloSection initial={data.solo} initialNow={now} loggedIn={data.loggedIn} />
      <TodayMatches matches={data.todayMatches} now={now} />
      <StandingsSection standings={data.standings} year={now.getFullYear()} />
      <AdBanner ad={data.ads.home} />
      <CommunitySection posts={data.posts} now={now} />
      <ReviewSection reviews={data.reviews} now={now} />
      <ContentSection news={data.news} shorts={data.shorts} now={now} />

      <HomePopups popupAd={data.ads.popup} />
      </TeamLogosProvider>
    </main>
  );
}
