import { getTranslations } from 'next-intl/server';
import { adFor } from 'warding-api';
import { fetchAds, fetchChampionPick, fetchGameRatings, fetchLiveEvents, fetchMatchGames, fetchMatchInfo } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';

import { DDRAGON_FALLBACK } from '../lib/assets';
import { initialSet } from '../lib/derive';

import { MatchDetailHeader } from './MatchDetailHeader';
import { MatchDetailStage } from './MatchDetailStage';

type Search = { tab?: string; set?: string };

const asInt = (v: string | undefined, max: number): number | null => {
  if (v === undefined || !/^[0-9]{1,3}$/.test(v)) return null;
  const n = Number(v);
  return n >= 0 && n <= max ? n : null;
};

/** Data Dragon 최신 버전(Dart `ChampionImage.refreshDdragonVersion`). 실패하면 고정 버전을 쓴다. */
async function ddragonVersion(): Promise<string> {
  try {
    const res = await fetch('https://ddragon.leagueoflegends.com/api/versions.json', { next: { revalidate: 3600 } });
    if (!res.ok) return DDRAGON_FALLBACK;
    const v: unknown = await res.json();
    const first = Array.isArray(v) ? v[0] : null;
    return typeof first === 'string' && /^\d+\.\d+\.\d+$/.test(first) ? first : DDRAGON_FALLBACK;
  } catch {
    return DDRAGON_FALLBACK;
  }
}

/**
 * 경기 상세 — Flutter `match_detail_screen.dart` 의 웹 구현.
 *
 * 서버가 경기·세트 목록·첫 세트의 세 응답을 SSR 로 그리고, 세트 전환·탭·5초 폴링·경기
 * 알림은 클라이언트 경계 `MatchDetailStage` 가 맡는다. 쿼리 `tab`(0 픽·1 이벤트·2 평점)과
 * `set` 은 푸시·위젯 딥링크가 넘기는 값이다.
 *
 * **전부 비회원 조회가 열려 있다**(실측 2026-11-24). 라이브 세트가 5초마다 바뀌어
 * 캐시하지 않는다. 평점만 토큰이 있으면 `myRating` 이 채워진다.
 */
export async function MatchDetailPage({ matchId, searchParams }: { matchId: string; searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const t = await getTranslations('matchDetail');
  const token = await readAuthToken();
  const noStore = { cache: 'no-store' as const };

  const [info, games, ddv, ads] = await Promise.all([
    fetchMatchInfo(matchId, noStore),
    fetchMatchGames(matchId, noStore),
    ddragonVersion(),
    fetchAds({ revalidate: 300 }),
  ]);
  const match = info.ok ? info.value : games.ok ? games.value.match : null;
  if (match === null) {
    return (
      <>
        <MatchDetailHeader />
        <p className="activity-empty">{t('loadInfoFailed')}</p>
      </>
    );
  }

  const list = games.ok ? games.value.games : [];
  const set = initialSet(list, asInt(sp.set, 99));
  const game = list.find((g) => g.gameOrder === set);
  const [pick, events, ratings] =
    game !== undefined && game.status !== 'SCHEDULED'
      ? await Promise.all([
          fetchChampionPick(game.gameId, noStore),
          fetchLiveEvents(game.gameId, noStore),
          // 평점은 끝난 세트만(네이티브 `ensureRatingsLoaded` 가 ENDED 만 허용).
          game.status === 'ENDED'
            ? fetchGameRatings(game.gameId, token === null ? noStore : { token, ...noStore })
            : null,
        ])
      : [null, null, null];

  return (
    <MatchDetailStage
      initial={{
        match,
        games: list,
        set,
        tab: asInt(sp.tab, 2) ?? 0,
        link: { tab: asInt(sp.tab, 2), set: asInt(sp.set, 99) },
        ddragonVersion: ddv,
        ad: ads.ok ? adFor(ads.value, 'match_detail') : null,
        data: {
          pick: pick?.ok ? pick.value : null,
          events: events?.ok ? events.value : null,
          ratings: ratings?.ok ? ratings.value : null,
        },
      }}
      loggedIn={token !== null}
    />
  );
}
