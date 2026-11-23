import {
  API_HOST,
  fetchPlayerDetail,
  fetchPlayerSoloRank,
  fetchPlayerWorlds,
} from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';

import { HeroCard, NextMatchCard, StatsRow } from './HeroCards';
import { PlayerHeader } from './PlayerHeader';
import { PlayerTabs } from './PlayerTabs';
import { SoloPanel } from './SoloPanel';
import { WorldsPanel } from './WorldsPanel';

/**
 * 선수 페이지 — 열일곱 번째 웹뷰 전환 화면. **읽기 전용 1단계다.**
 *
 * 구독 시트·응원·경기 알림·실시간 5초 폴링은 아직 없다(쓰기와 갱신은 다음
 * 단계). 그래서 솔랭 중이어도 경과 시간이 흐르지 않는다 — 렌더 시점 값이다.
 *
 * **비회원 조회가 열려 있다**(실측 2026-11-23, HTTP 200). 토큰이 있으면
 * `subscribed`·`cheerMine` 이 채워지므로 캐시하지 않고, 없으면 짧게 캐시한다.
 * 상세가 404 면 없는 선수, 월즈·솔랭이 실패해도 상세는 그린다(Dart 도 세 호출을
 * 따로 잡는다 — 탭 하나가 죽어도 화면은 선다).
 */
export async function PlayerPage({ playerId }: { playerId: number }) {
  const token = await readAuthToken();
  const options = token === null ? { revalidate: 15 } : { token, cache: 'no-store' as const };

  const [detail, worlds, solo] = await Promise.all([
    fetchPlayerDetail(playerId, options),
    fetchPlayerWorlds(playerId, options),
    fetchPlayerSoloRank(playerId, options),
  ]);

  if (!detail.ok) {
    const notFound = detail.failure.kind === 'server' && detail.failure.statusCode === 404;
    return (
      <>
        <PlayerHeader title="" />
        <p className="activity-empty">
          {notFound ? '선수 정보를 찾을 수 없어요' : '선수 정보를 불러오지 못했어요'}
        </p>
      </>
    );
  }

  const d = detail.value;
  const now = new Date();
  const w = worlds.ok ? worlds.value : null;
  const s = solo.ok ? solo.value : null;

  return (
    <>
      <PlayerHeader title={d.playerName} subscribed={d.subscribed} />
      <div className="pl-body">
        <HeroCard detail={d} host={API_HOST} now={now} />
        {d.nextMatch !== null ? <NextMatchCard match={d.nextMatch} host={API_HOST} now={now} /> : null}
        <StatsRow stats={d.stats} />
        <PlayerTabs
          worlds={
            <WorldsPanel
              detail={d}
              worlds={w}
              soloGames={(s?.games ?? []).map((g) => ({ championName: g.championName, endedAt: g.endedAt }))}
              host={API_HOST}
              now={now}
            />
          }
          solo={<SoloPanel detail={d} solo={s} host={API_HOST} now={now} />}
        />
      </div>
    </>
  );
}
