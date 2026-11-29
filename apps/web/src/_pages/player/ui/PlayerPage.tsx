import { getTranslations } from 'next-intl/server';
import { API_HOST, fetchPlayerDetail } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';
import { PullToRefresh } from '@/shared/ui';

import { loadStoryPlayers, type StoryPlayer } from '../api/load';
import { weeklyCheerSource } from '../lib/hero/weeklyCheer';
import type { PlayerTab } from '../lib/tabs';
import { MyPlayersRow } from './MyPlayersRow';
import { PlayerHeader } from './PlayerHeader';
import { PlayerStage } from './PlayerStage';
import { CheerTab } from './tabs/CheerTab';
import { FeedTab } from './tabs/FeedTab';
import { RecordTab } from './tabs/RecordTab';
import { ScheduleTab } from './tabs/ScheduleTab';
import { WikiTab } from './tabs/WikiTab';

/**
 * 선수 페이지(팬 위키) — 내 선수 줄 + 히어로 + 탭 5개(피드·일정·위키·기록·응원).
 *
 * **서버가 그리는 것**: 상세·내 선수 줄·이번 주 응원·**활성 탭 내용**(`?tab=` — 라우트가 넘긴다).
 * 다른 탭의 데이터는 받지 않는다(기록 탭을 열 때만 솔랭 응답을 받는다). **클라이언트 경계**는
 * 상태를 쥐는 `PlayerStage`(구독 시트·응원·경기 알림·5초 실시간 갱신)와 탭 바·칩·시트뿐이다.
 *
 * **비회원 조회가 열려 있다**(실측 2026-11-23, HTTP 200). 토큰이 있으면 `subscribed`·`cheerMine` 이
 * 채워지므로 캐시하지 않고, 없으면 짧게 캐시한다. 상세가 404 면 없는 선수.
 */
export async function PlayerPage({
  playerId,
  tab,
  tabRoot = false,
  stories: preloadedStories,
}: {
  playerId: number;
  tab: PlayerTab;
  /**
   * 하단 네비 "내 선수" 탭의 루트(`/my-player`)로 그린다 — 뒤로가기를 그리지 않고, 내 선수 줄의 칩이
   * 히스토리를 쌓지 않는 `/my-player?id=` 로 간다. 선수 상세(`/player/[id]`)는 기본값(false)이다.
   */
  tabRoot?: boolean;
  /** 내 선수 줄 데이터를 호출부가 이미 받았으면 다시 받지 않는다(탭 루트가 구독 목록을 먼저 본다). */
  stories?: StoryPlayer[];
}) {
  const t = await getTranslations('player');
  const token = await readAuthToken();
  const options =
    token === null ? { revalidate: 15 } : { token, cache: 'no-store' as const };
  const now = new Date();

  const [detail, stories, weeklyCheer] = await Promise.all([
    fetchPlayerDetail(playerId, options),
    preloadedStories ?? loadStoryPlayers(token, now),
    weeklyCheerSource.weeklyCheer(playerId),
  ]);

  if (!detail.ok) {
    const notFound = detail.failure.kind === 'server' && detail.failure.statusCode === 404;
    return (
      <>
        <PlayerHeader title="" hideBack={tabRoot} />
        <p className="activity-empty">{notFound ? t('notFound') : t('loadFailed')}</p>
      </>
    );
  }

  const d = detail.value;
  const loggedIn = token !== null;

  return (
    // key — 내 선수 줄·만난 선수 링크로 다른 선수에게 이동하면 같은 인스턴스가 재사용돼 이전 선수의
    // 상세·응원 상태와 폴링 대상 id 가 남는다. 선수가 바뀔 때만 다시 마운트한다(같은 선수의 탭 전환은 유지).
    <PlayerStage
      key={d.playerId}
      initial={d}
      initialNow={now}
      host={API_HOST}
      loggedIn={loggedIn}
      weeklyCheer={weeklyCheer}
      activeTab={tab}
      tabRoot={tabRoot}
      topSlot={
        <MyPlayersRow players={stories} currentId={playerId} host={API_HOST} tabRoot={tabRoot} />
      }
    >
      {/* Dart `AppRefreshIndicator(showCompleteSnackBar: false)` — 당기면 다시 받되 완료 스낵바는 없다. */}
      <PullToRefresh silent />
      {tab === 'feed' ? (
        <FeedTab playerId={playerId} playerName={d.playerName} teamCode={d.teamCode} now={now} />
      ) : tab === 'schedule' ? (
        <ScheduleTab playerId={playerId} loggedIn={loggedIn} />
      ) : tab === 'wiki' ? (
        <WikiTab playerId={playerId} loggedIn={loggedIn} />
      ) : tab === 'record' ? (
        <RecordTab detail={d} host={API_HOST} now={now} options={options} />
      ) : (
        <CheerTab playerId={playerId} playerName={d.playerName} loggedIn={loggedIn} />
      )}
    </PlayerStage>
  );
}
