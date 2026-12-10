import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { API_HOST, fetchPlayerDetail } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';
import { PullToRefresh } from 'warding-ui';

import { loadCheerSummary } from '../api/cheerLoad';
import { loadStoryPlayers, type StoryPlayer } from '../api/load';
import { neighborHrefs } from '../lib/neighbors';
import type { PlayerTab } from '../lib/tabs';
import { MyPlayersRow } from './MyPlayersRow';
import { PlayerHeader } from './PlayerHeader';
import { PlayerStage } from './PlayerStage';
import { TabPending } from './TabPending';
import { TabSlide } from './TabSlide';
import { CheerTab } from './tabs/CheerTab';
import { FeedTab } from './tabs/FeedTab';
import { RecordTab } from './tabs/RecordTab';
import { ScheduleTab } from './tabs/ScheduleTab';
import { WikiTab } from './tabs/WikiTab';

/**
 * 선수 페이지(팬 위키) — 내 선수 줄 + 히어로 + 탭 5개(피드·일정·위키·기록·응원).
 *
 * **서버가 그리는 것**: 상세·내 선수 줄·이번 주 응원·**탭 다섯 개의 내용**(탭마다 `Suspense` 로 스트리밍).
 * 탭 전환은 서버를 다시 부르지 않는다(경기 상세와 같다) — 켜진 탭만 클라이언트가 바꾼다. `?tab=` 은 처음 켤 탭이다.
 * 그래서 기록 탭의 솔랭·월즈 응답도 페이지를 열 때 함께 받는다(탭을 안 열어도). **클라이언트 경계**는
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

  const [detail, stories, cheers] = await Promise.all([
    fetchPlayerDetail(playerId, options),
    preloadedStories ?? loadStoryPlayers(token, now),
    loadCheerSummary(playerId, token),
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
  // 이번 주 응원 — 응원 탭과 같은 요청이다(`React.cache`). 못 받으면 히어로가 그 칸을 그리지 않는다(0 으로 속이지 않는다).
  const weeklyCheer = cheers.ok ? cheers.value.weekTotal : null;
  const loggedIn = token !== null;
  const pending = <TabPending label={t('loading')} />;
  const { prev, next } = neighborHrefs(
    stories.map((p) => p.playerId),
    playerId,
    tabRoot,
  );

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
      prevHref={prev}
      nextHref={next}
      topSlot={
        <MyPlayersRow players={stories} currentId={playerId} host={API_HOST} tabRoot={tabRoot} />
      }
    >
      {/* Dart `AppRefreshIndicator(showCompleteSnackBar: false)` — 당기면 다시 받되 완료 스낵바는 없다. */}
      <PullToRefresh silent />
      {/* 다섯 탭을 모두 내려 보낸다 — 탭 전환은 클라이언트가 가리고 보이기만 한다(서버를 다시 부르지 않는다).
          탭마다 Suspense 라 느린 탭이 첫 화면이나 다른 탭을 막지 않는다. `tab`(?tab=)은 처음 켤 탭이다. */}
      <TabSlide
        panels={{
          feed: (
            <Suspense fallback={pending}>
              <FeedTab playerId={playerId} playerName={d.playerName} teamCode={d.teamCode} now={now} />
            </Suspense>
          ),
          schedule: (
            <Suspense fallback={pending}>
              <ScheduleTab playerId={playerId} loggedIn={loggedIn} />
            </Suspense>
          ),
          wiki: (
            <Suspense fallback={pending}>
              <WikiTab playerId={playerId} loggedIn={loggedIn} />
            </Suspense>
          ),
          record: (
            <Suspense fallback={pending}>
              <RecordTab detail={d} host={API_HOST} now={now} options={options} />
            </Suspense>
          ),
          cheer: (
            <Suspense fallback={pending}>
              <CheerTab playerId={playerId} playerName={d.playerName} loggedIn={loggedIn} />
            </Suspense>
          ),
        }}
      />
    </PlayerStage>
  );
}
