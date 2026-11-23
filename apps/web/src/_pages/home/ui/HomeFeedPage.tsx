import { loadHome } from '../api/load';

import { CommunitySection, ReviewSection } from './FeedSections';
import { ContentSection } from './ContentSection';
import { HomeHeader } from './HomeHeader';
import { NoticeBanner } from './NoticeBanner';
import { SoloSection } from './SoloSection';
import { StandingsSection } from './StandingsSection';
import { TodayMatches } from './TodayMatches';

type Search = { league?: string };

/**
 * 홈 — Flutter `home_screen.dart` 의 웹 구현(스물네 번째 전환 화면).
 *
 * **하단 탭은 네이티브가 그린다**(`webview_tab_screen`) — 웹은 본문만 그린다.
 *
 * 섹션 순서는 네이티브와 같다: 솔랭 → 오늘 경기 → 순위표 → (응원 광고) → 커뮤니티 →
 * 평점 한줄평 → 콘텐츠. 데이터는 섹션마다 따로 받고 **한 섹션이 실패해도 나머지는 그려진다**
 * (`loadHome`). 로그인 상태에서는 캐시하지 않는다 — 구독·솔랭·알림이 사용자마다 다르다.
 *
 * **옮기지 않은 것(TODO)**: 응원 광고 배너(`CheerAdBanner`)·사용 가이드 팝업(첫 실행 1회
 * 목업 UI)·앱 복귀 시 자동 새로고침(웹뷰는 다시 열 때 서버가 새로 그린다)·평점 한줄평 강조
 * 이동. 홈 목업(`HOME_MOCKS`)은 의도적으로 옮기지 않았다 — 실데이터만 그린다.
 */
export async function HomeFeedPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const data = await loadHome({ league: sp.league });
  const { now } = data;

  return (
    <main className="hm">
      <HomeHeader unreadCount={data.unreadCount} />
      {data.notice !== null ? <NoticeBanner id={data.notice.id} title={data.notice.title} /> : null}

      <SoloSection solo={data.solo} now={now} />
      <TodayMatches matches={data.todayMatches} now={now} />
      <StandingsSection standings={data.standings} year={now.getFullYear()} />
      <CommunitySection posts={data.posts} now={now} />
      <ReviewSection reviews={data.reviews} now={now} />
      <ContentSection news={data.news} shorts={data.shorts} now={now} />
    </main>
  );
}
