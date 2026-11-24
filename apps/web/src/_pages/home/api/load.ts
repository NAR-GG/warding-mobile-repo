import {
  adFor,
  expandAllLeagues,
  isLiveMatchStatus,
  type Ad,
  type FinishedSoloPlayer,
  type LiveSoloPlayer,
  type Notice,
  type NewsArticle,
  type PlayerSubscription,
  type WorldsSoloSnapshot,
  type PostSummary,
  type RecentRating,
  type ScheduleMatch,
  type ShortsVideo,
  type StandingsResult,
  type FilterLeague,
} from 'warding-api';
import {
  fetchAds,
  fetchHomeNews,
  fetchMyPlayerSubscriptions,
  fetchMyProfile,
  fetchMySoloRank,
  fetchMyWorldsSoloRank,
  fetchNotifications,
  fetchOnboardingTeams,
  fetchPosts,
  fetchPromotedNotices,
  fetchRecentRatings,
  fetchScheduleFilters,
  fetchSchedulesByDate,
  fetchShortsPage,
  fetchStandings,
} from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';

import {
  COMMUNITY_POST_COUNT,
  REVIEW_COUNT,
  SHORTS_CARD_COUNT,
  liveFirst,
  pickLeague,
  standingsChips,
} from '../lib/rules';

// **'use server' 가 아니다.** 서버 컴포넌트가 직접 부르는 함수라, 서버 액션으로
// 만들면 클라이언트가 호출할 수 있는 공개 엔드포인트가 된다.

/**
 * 섹션마다 따로 부른다 — Dart `HomeViewModel.refreshAll` 이 `Future.wait` 로 섹션을
 * 서로 기다리지 않게 한 것과 같다. **한 섹션이 실패해도 나머지는 그려진다**(각 값이
 * 비어 있거나 null 이면 그 섹션이 숨는다 — 에러 화면은 spec 상 그리지 않는다).
 */

const kstDate = (now: Date): string => {
  const k = new Date(now.getTime() + 9 * 3_600_000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${k.getUTCFullYear()}-${p(k.getUTCMonth() + 1)}-${p(k.getUTCDate())}`;
};

export type HomeSolo = {
  /** 구독 선수 전체(구독 N명 = 길이). 비회원·실패는 빈 배열. */
  subscribed: PlayerSubscription[];
  live: LiveSoloPlayer[];
  finished: FinishedSoloPlayer[];
  /** 월즈 솔랭. 서버 명단이 비면(대회 전·후) null — 블록 전체가 숨는다. */
  worlds: HomeWorlds | null;
};

export type HomeWorlds = {
  /** 월즈 명단의 팀 수(진입 줄 "N팀 선수 …"). 팀 없는 선수는 세지 않는다. */
  teamCount: number;
  /** 지금 솔랭 중인 월즈 선수 전체(구독 포함). 최근 시작 먼저. */
  liveAll: LiveSoloPlayer[];
  /** 아무도 솔랭 중이 아닐 때 한 줄에 보여줄 "마지막" 판. */
  lastFinished: FinishedSoloPlayer | null;
};

export type HomeStandings = {
  chips: { code: string; label: string; selectable: boolean }[];
  selected: string | null;
  result: StandingsResult | null;
};

export type HomeShorts = {
  all: ShortsVideo[];
  /** 응원팀 코드. 없으면 null — "응원 팀" 필터가 설정 안내를 띄운다. */
  teamCode: string | null;
  team: ShortsVideo[];
};

export type HomeData = {
  loggedIn: boolean;
  now: Date;
  notice: Notice | null;
  unreadCount: number;
  solo: HomeSolo;
  todayMatches: ScheduleMatch[];
  standings: HomeStandings;
  posts: PostSummary[];
  reviews: RecentRating[];
  news: NewsArticle[];
  shorts: HomeShorts;
  /** 백오피스 광고. 자리에 걸린 게 없거나 조회가 실패하면 null — 모집 배너를 그린다. */
  ads: { home: Ad | null; popup: Ad | null };
  /** 팀 코드(대문자) → 로고 URL. 코드만 내려오는 자리(한줄평·솔랭·쇼츠)가 쓴다 — Dart `TeamLogoDirectory`. */
  teamLogos: Record<string, string>;
};

type Query = { league?: string };

/**
 * `withSubs` 가 false 면 구독 목록을 다시 받지 않는다(`subscribed` 는 빈 배열) — 5초 폴링이
 * 매번 구독까지 받지 않게 한다. 구독은 사용자가 바꿀 때만 바뀐다.
 */
export async function loadSolo(token: string | null, now: Date, withSubs = true): Promise<HomeSolo> {
  const empty: HomeSolo = { subscribed: [], live: [], finished: [], worlds: null };
  const worldsOpt = token === null ? { revalidate: 10 } : { token, cache: 'no-store' as const };
  const [subs, solo, worlds] = await Promise.all([
    token === null || !withSubs ? null : fetchMyPlayerSubscriptions({ token, cache: 'no-store' }),
    token === null ? null : fetchMySoloRank(now, { token, cache: 'no-store' }),
    fetchMyWorldsSoloRank(now, worldsOpt),
  ]);
  const w = worlds.ok ? worlds.value : null;
  return {
    ...empty,
    subscribed: subs !== null && subs.ok ? subs.value.filter((p) => p.subscribed) : [],
    live: solo !== null && solo.ok ? solo.value.live : [],
    finished: solo !== null && solo.ok ? solo.value.finished : [],
    worlds: w === null || w.players.length === 0 ? null : toWorlds(w),
  };
}

/** Dart `SoloRankViewModel.worldsLiveAll`·`worldsLastFinished`·`worldsTeamCount`. */
function toWorlds(w: WorldsSoloSnapshot): HomeWorlds {
  const liveAll = [...new Map(w.solo.live.map((p) => [p.name, p])).values()].sort(
    (a, b) => a.elapsedSeconds - b.elapsedSeconds,
  );
  const liveNames = new Set(liveAll.map((p) => p.name));
  const latest = new Map<string, FinishedSoloPlayer>();
  for (const p of w.solo.finished) {
    if (liveNames.has(p.name)) continue;
    const prev = latest.get(p.name);
    if (prev === undefined || p.minutesAgo < prev.minutesAgo) latest.set(p.name, p);
  }
  const lastFinished = [...latest.values()].sort((a, b) => a.minutesAgo - b.minutesAgo)[0] ?? null;
  return {
    teamCount: new Set(w.players.filter((p) => p.teamCode !== '').map((p) => p.teamCode)).size,
    liveAll,
    lastFinished,
  };
}

async function loadStandings(leagues: readonly FilterLeague[], serverDefault: string, requested?: string): Promise<HomeStandings> {
  const chips = standingsChips(leagues).map((l) => ({
    code: l.code,
    label: l.name !== '' ? l.name : l.code === 'WORLDS' ? '월즈' : l.code,
    selectable: l.standings === true,
  }));
  const selected = pickLeague(standingsChips(leagues), requested, serverDefault);
  if (selected === null) return { chips, selected, result: null };
  const r = await fetchStandings(selected, { revalidate: 60 });
  return { chips, selected, result: r.ok ? r.value : null };
}

/** 응원팀 코드 — 프로필의 팀 id → 온보딩 팀 목록의 코드. 없으면 null. */
async function preferredTeamCode(token: string | null): Promise<string | null> {
  if (token === null) return null;
  const [profile, teams] = await Promise.all([
    fetchMyProfile({ token, cache: 'no-store' }),
    fetchOnboardingTeams({ revalidate: 3600 }),
  ]);
  if (!profile.ok || !teams.ok || profile.value.favoriteTeamId === null) return null;
  return teams.value.find((t) => t.id === profile.value.favoriteTeamId)?.code ?? null;
}

async function loadShorts(token: string | null): Promise<HomeShorts> {
  const teamCode = await preferredTeamCode(token);
  const [all, team] = await Promise.all([
    fetchShortsPage({ size: SHORTS_CARD_COUNT }, { revalidate: 60 }),
    teamCode === null
      ? null
      : fetchShortsPage({ size: SHORTS_CARD_COUNT, teamCode }, { revalidate: 60 }),
  ]);
  return {
    all: all.ok ? all.value.videos : [],
    teamCode,
    team: team !== null && team.ok ? team.value.videos : [],
  };
}

export async function loadHome({ league }: Query): Promise<HomeData> {
  const token = await readAuthToken();
  const now = new Date();
  // 로그인 상태에서는 캐시하지 않는다 — `viewer` 가 사용자마다 다르다.
  const authed = token === null ? { revalidate: 15 } : { token, cache: 'no-store' as const };

  const filters = await fetchScheduleFilters('LCK', { revalidate: 3600 });
  const leagues = filters.ok ? filters.value.leagues : [];
  const serverDefault = filters.ok ? filters.value.defaultLeague : '';
  const dayLeagues = expandAllLeagues(['ALL'], leagues.map((l) => l.code));

  const [notices, unread, solo, today, standings, posts, reviews, news, shorts, ads, teams] = await Promise.all([
    fetchPromotedNotices({ revalidate: 60 }),
    // 벨 배지는 알림함 **전체** 범위다(Dart 주석). 장식이라 실패는 0.
    token === null ? null : fetchNotifications({ size: 1 }, { token, cache: 'no-store' }),
    loadSolo(token, now),
    fetchSchedulesByDate({ date: kstDate(now), leagues: dayLeagues }, { cache: 'no-store' }),
    loadStandings(leagues, serverDefault, league),
    fetchPosts({ size: COMMUNITY_POST_COUNT }, authed),
    fetchRecentRatings({ size: 20 }, token === null ? { revalidate: 30 } : { token, cache: 'no-store' }),
    fetchHomeNews({ revalidate: 300 }),
    loadShorts(token),
    fetchAds({ revalidate: 300 }),
    fetchOnboardingTeams({ revalidate: 3600 }),
  ]);

  return {
    loggedIn: token !== null,
    now,
    notice: notices.ok ? (notices.value[0] ?? null) : null,
    unreadCount: unread !== null && unread.ok ? unread.value.unreadCount : 0,
    solo,
    todayMatches: today.ok ? liveFirst(today.value, isLiveMatchStatus) : [],
    standings,
    posts: posts.ok ? posts.value.posts : [],
    reviews: reviews.ok ? reviews.value.slice(0, REVIEW_COUNT) : [],
    news: news.ok ? news.value : [],
    shorts,
    ads: {
      home: ads.ok ? adFor(ads.value, 'home') : null,
      popup: ads.ok ? adFor(ads.value, 'popup') : null,
    },
    teamLogos: Object.fromEntries(
      (teams.ok ? teams.value : [])
        .filter((t) => t.code !== '' && t.imageUrl !== '')
        .map((t) => [t.code.toUpperCase(), t.imageUrl]),
    ),
  };
}
