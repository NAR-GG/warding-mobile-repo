import { getTranslations } from 'next-intl/server';
import {
  fetchMatchGames,
  fetchMyPlayerSubscriptions,
  fetchMyProfile,
  fetchOnboardingTeams,
  fetchPlayerRatingDetail,
} from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';
import { positionLabel } from '@/shared/lib';
import { RatingDistribution } from '@/widgets/rating-distribution';

import { PlayedChampCard } from './PlayedChampCard';
import { RatingShell, type RatingSetOption } from './RatingShell';
import { RatingSheet } from './RatingSheet';
import { ReviewList } from './ReviewList';

/**
 * 선수 평점 상세 — 열 번째 웹뷰 전환 화면.
 *
 * **비회원 조회가 열려 있다**(실측 2026-11-23, HTTP 200). 그래서 본문·분포·
 * 한줄평은 토큰 없이도 SSR 로 그려지고, 로그인했을 때만 `myRating` 과
 * `reviews[].mine` 이 채워진다.
 *
 * **토큰이 있으면 캐시하지 않는다.** `myRating` 이 사용자마다 달라 공유
 * 캐시에 담으면 남의 "내 평점" 이 보인다 — 커뮤니티 상세의 `viewer` 와 같은
 * 이유다. 비로그인 응답은 누구에게나 같아 짧게 캐시한다.
 *
 * **URL 이 `gameId`·`participantId` 둘뿐이다.** 네이티브는
 * `PlayerRatingScreen` 에 인자를 8개 넘겨야 했는데(팀명·진영·세트 목록…),
 * 웹은 상세 응답이 그 값을 전부 들고 있어 호출부가 알 필요가 없다. 그래서
 * 내 평점 목록에서 **브리지 없이 `<Link>` 하나로** 이어진다.
 *
 * **세트 드롭다운은 경기 상세에서 들어올 때만 목록이 있다.** 네이티브는 호출부가
 * `sets`·`games` 를 넘기는데(경기 상세만 넘긴다 — 홈·내 평점은 빈 값), 웹은 같은 값을
 * 쿼리로 받는다: `?match=<matchId>&set=<세트 번호>`. 매치의 세트 목록은 여기서 서버가
 * 가져온다. `?highlight=<ratingId>` 는 홈 한줄평 타일에서 들어올 때 그 평점으로
 * 스크롤하라는 표시다(네이티브 `highlightRatingId`).
 */
export async function PlayerRatingPage({
  params,
  searchParams,
}: {
  params: Promise<{ gameId: string; participantId: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = await getTranslations('playerRating');
  const { gameId, participantId: raw } = await params;
  const sp = (await searchParams) ?? {};
  const participantId = Number(raw);
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const matchRaw = one(sp.match);
  const matchId = matchRaw !== undefined && /^[0-9]+$/.test(matchRaw) ? matchRaw : null;
  const backToMatch = matchId !== null && one(sp.from) === 'home';
  const highlightRaw = one(sp.highlight);
  const highlightId = highlightRaw !== undefined && /^[0-9]+$/.test(highlightRaw) ? Number(highlightRaw) : null;

  if (!Number.isFinite(participantId)) {
    return <main className="post-error">{t('invalidUrl')}</main>;
  }

  const token = await readAuthToken();

  const [result, games] = await Promise.all([
    fetchPlayerRatingDetail(
      { gameId, participantId },
      token === null
        ? { revalidate: 60 }
        : { token, cache: 'no-store' as const },
    ),
    matchId === null ? null : fetchMatchGames(matchId, { revalidate: 30 }),
  ]);

  // 세트 목록·현재 세트. 매치를 못 가져오면 목록 없이 그린다(네이티브 `sets.isEmpty`).
  const gameList = games !== null && games.ok ? games.value.games : [];
  const sets: RatingSetOption[] = gameList
    .filter((g) => g.gameId !== '')
    .map((g) => ({ order: g.gameOrder, gameId: g.gameId }));
  const currentOrder =
    gameList.find((g) => g.gameId === gameId)?.gameOrder ?? (Number(one(sp.set)) || null);

  if (!result.ok) {
    const { kind } = result.failure;
    const message = kind === 'network' ? t('unstable') : t('loadFailed');
    return (
      <RatingShell sets={sets} currentOrder={currentOrder} matchId={matchId} playerId={0} backToMatch={backToMatch}>
        <p className="activity-empty">{message}</p>
      </RatingShell>
    );
  }

  const d = result.value;
  // 내 댓글 카드의 프로필·응원팀 로고와 구독 유도 배너(네이티브 VM 의 `_loadProfile`·`_loadSubscription`).
  // 둘 다 부가 정보라 실패해도 화면은 그린다(기본 실루엣·구독 아님).
  let myProfileImageUrl: string | null = null;
  let myTeamImageUrl: string | null = null;
  let subscribed = false;
  if (token !== null) {
    const [me, teams, subs] = await Promise.all([
      fetchMyProfile({ token, cache: 'no-store' }),
      fetchOnboardingTeams({ revalidate: 3600 }),
      fetchMyPlayerSubscriptions({ token, cache: 'no-store' }),
    ]);
    if (me.ok) {
      myProfileImageUrl = me.value.profileImageUrl;
      const teamId = me.value.favoriteTeamId;
      if (teamId !== null && teams.ok) myTeamImageUrl = teams.value.find((x) => x.id === teamId)?.imageUrl ?? null;
    }
    if (subs.ok) subscribed = subs.value.some((p) => p.playerId === d.player.playerId && p.subscribed);
  }
  const position = positionLabel(d.player.role, t);

  return (
    <RatingShell
      sets={sets}
      currentOrder={currentOrder}
      matchId={matchId}
      playerId={d.player.playerId}
      backToMatch={backToMatch}
    >
      {/* 챔피언 스플래시 아트 카드. 네이티브 화면의 첫인상을 만드는 요소라
          텍스트 줄로 대체하지 않는다. */}
      <PlayedChampCard player={d.player} />

      <RatingDistribution
        rating={d.averageRating}
        raterCount={d.ratingCount}
        distribution={d.distribution}
      />

      <RatingSheet
        gameId={gameId}
        participantId={participantId}
        playerId={d.player.playerId}
        setNo={currentOrder}
        playerName={d.player.playerName}
        position={position}
        signedIn={token !== null}
        rateable={d.rateable}
        myRating={d.myRating}
        myProfileImageUrl={myProfileImageUrl}
        myTeamImageUrl={myTeamImageUrl}
        subscribed={subscribed}
      />

      <ReviewList
        // 저장·삭제·세트 전환으로 서버가 목록을 다시 내려 주면 누적해 둔 페이지를 버린다(네이티브 `load()`).
        key={`${gameId}-${participantId}-${d.reviews.map((r) => `${r.ratingId}.${r.rating}.${r.comment?.length ?? 0}`).join('|')}`}
        gameId={gameId}
        participantId={participantId}
        initialReviews={d.reviews}
        hasMore={d.page + 1 < d.totalPages}
        highlightId={highlightId}
      />
    </RatingShell>
  );
}
