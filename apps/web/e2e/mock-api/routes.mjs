// 목 API 의 핸들러 — 로그인이 필요한 GET, 쓰기(POST/PUT/DELETE), 상태가 바뀌는 것.
//
// 응답 모양은 `packages/api/src/**/fixtures/*.json`(실서버에서 받은 샘플, 매퍼 회귀 테스트가
// 이미 쓴다)과 `wiki/references/openapi_spec.json` 을 따른다. 공개 GET 은 여기서 다루지 않고
// `recorded/` 에서 나간다(server.mjs).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { handleWiki, patchWiki, resetWiki } from './wiki.mjs';

import { handleSchedule } from './scheduleRoutes.mjs';

import { handleCheer, resetCheer } from './cheerRoutes.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const pkg = (rel) => JSON.parse(readFileSync(join(here, '../../../../packages/api/src', rel), 'utf8'));

const unauthorized = { status: 401, body: { message: 'unauthorized' } };

/** 테스트 사이에 초기화되는 상태. */
let state;
export function resetState() {
  resetWiki();
  resetCheer();
  state = {
    /** 내 평점 — `PUT/DELETE my-rating` 이 쓰고, 평점 상세 응답의 `myRating` 으로 되돌려 준다. */
    myRatings: new Map(),
    profile: {
      id: 7,
      nickname: '이이테스트#1234',
      name: '이이테스트',
      tag: '1234',
      email: null,
      favoriteTeamId: 39,
      profileImageUrl: null,
      favoriteTeamChangeAvailableFrom: null,
    },
    quiet: pkg('quiet-hours/fixtures/quiet-hours.json'),
    notifications: [
      { id: 101, type: 'COMMUNITY_COMMENT', title: '새 댓글', body: '내 글에 댓글이 달렸어요', data: { postId: 194 }, read: false, createdAt: '2026-11-24T10:00:00' },
      { id: 102, type: 'COMMUNITY_LIKE', title: '추천', body: '내 글을 추천했어요', data: { postId: 194 }, read: true, createdAt: '2026-11-23T10:00:00' },
    ],
    liked: new Map(), // postId → { liked, count }
    scrapped: new Set(),
    commentLikes: new Map(),
    alarms: new Map(), // matchId → draft
    teamSubs: pkg('subscription/fixtures/team-subscriptions.json'),
    playerSubs: pkg('subscription/fixtures/player-subscriptions.json'),
    deletedNotifications: new Set(),
  };
}
resetState();

/** 테스트가 내 선수 구독 목록을 바꿀 때 쓴다 — `POST /__e2e/player-subs`(배열). */
export function patchPlayerSubs(list) {
  state.playerSubs = list;
}

/** 선수 상세 녹화는 339 하나뿐이라, 구독 픽스처의 선수(3784)는 같은 응답에서 이름·id 만 바꿔 준다. */
const PLAYER_339 = JSON.parse(
  readFileSync(join(here, 'recorded/GET_api_mobile_players_339___649bc639.json'), 'utf8'),
);

/** 위키 상태 주입 — `POST /__e2e/wiki`(`wiki.mjs`). */
export { patchWiki };

/** 테스트가 프로필 상태(응원팀 변경 잠금 등)를 바꿀 때 쓴다 — `POST /__e2e/profile`. */
export function patchProfile(patch) {
  state.profile = { ...state.profile, ...patch };
}

const ok = (body, status = 200) => ({ status, body });
const noContent = () => ({ status: 204, body: undefined });

/**
 * @param {{method:string,path:string,query:URLSearchParams,body:any,loggedIn:boolean}} req
 * @returns {Promise<{status?:number,body?:any,headers?:object}|null>} null 이면 server.mjs 가 recorded/ 로 넘어간다.
 */
export async function handle({ method, path, query, body, loggedIn }) {
  const p = path.replace(/^\/api/, '');
  let m;

  // 선수 페이지 응원 탭(상태가 있는 목) — recorded/ 보다 먼저.
  const cheer = handleCheer({ method, path, query, body, loggedIn });
  if (cheer) return cheer;

  // 선수 일정(조회·제보) — 상대 날짜라 녹화본이 아니라 핸들러다.
  const schedule = handleSchedule({ method, path, query, body, loggedIn }, state);
  if (schedule) return schedule;

  // 선수 페이지 위키 — 상태 있는 합성 응답(`wiki.mjs`). 실서버는 위키·이력이 비어 있어 녹화본으로 못 탄다.
  const wikiReply = handleWiki({ method, path: p, query, body, loggedIn });
  if (wikiReply) return wikiReply;

  // ── 인증 필요한 것들 ───────────────────────────────────────────
  const needsAuth = /^\/(auth\/me|mobile\/me\/)/.test(p) || /^\/mobile\/community\/(blocks|reports)/.test(p);
  if (needsAuth && !loggedIn) return unauthorized;

  if (p === '/auth/me') {
    if (method === 'GET') return ok(state.profile);
    if (method === 'PUT') {
      if (body?.name === '중복닉') return { status: 409, body: { message: 'conflict' } };
      state.profile = { ...state.profile, ...body };
      return ok(state.profile);
    }
    if (method === 'DELETE') return noContent();
  }
  if (p === '/auth/me/profile-image/signature' || p === '/auth/me/community-image/signature') {
    return ok({
      apiKey: 'e2e', cloudName: 'e2e', timestamp: 1, signature: 'sig', folder: 'e2e', publicId: 'x', overwrite: true,
      uploadUrl: 'https://api.cloudinary.com/v1_1/e2e/image/upload',
    });
  }

  if (p === '/mobile/me/quiet-hours') {
    if (method === 'GET') return ok(state.quiet);
    if (method === 'PUT') {
      state.quiet = { ...state.quiet, ...body };
      return ok(state.quiet);
    }
  }
  if (p === '/mobile/me/solo-rank') return ok(pkg('solo-rank/fixtures/my-solo-rank.json'));
  if (p === '/mobile/me/ratings') return ok(pkg('rating/fixtures/my-ratings.json'));
  // 선수 페이지 피드 탭 팬 평점 — 선수 전체 평점(`/ratings`, 리그·시즌 구분 없음). 선수 339 의 실서버 응답에는 한줄평이 없어
  // 한줄평·링크 케이스를 보려고 339 에 한해 한줄평 2개를 얹는다(스펙 모양: 작성자 없이 리그·스테이지·상대).
  // 그 밖의 선수는 평점이 없는 빈 응답이다(섹션이 숨는다).
  if ((m = p.match(/^\/mobile\/players\/(\d+)\/ratings$/)) && method === 'GET') {
    if (m[1] !== '339') return ok({ average: 0, count: 0, distribution: [], reviews: [], reviewCount: 0 });
    const base = pkg('player/fixtures/player-ratings.json');
    const review = (ratingId, rating, comment) => ({
      ratingId,
      gameId: '115660540726095137',
      participantId: 8,
      teamSide: 'Blue',
      rating,
      comment,
      opponentTeamCode: 'T1',
      stage: '스위스 3라운드',
      leagueName: 'WORLDS',
      createdAt: '2026-12-07T10:00:00+09:00',
    });
    return ok({ ...base, reviews: [review(2, 4, '한타 이니시 좋았다'), review(1, 5, '라인전 최고')], reviewCount: 5 });
  }
  if ((m = p.match(/^\/mobile\/players\/(\d+)\/ratings\/reviews$/)) && method === 'GET') {
    return ok({ reviews: [], totalCount: 0, hasNext: false });
  }
  if (p === '/mobile/live/games/115660540726095137/participants/8/ratings') {
    return ok(pkg('rating/fixtures/player-rating-detail.json'));
  }

  // 알림함
  if (p === '/mobile/me/notifications') {
    if (method === 'GET') {
      const list = state.notifications.filter((n) => !state.deletedNotifications.has(n.id));
      return ok({ notifications: list, unreadCount: list.filter((n) => !n.read).length, page: 0, size: 20, totalElements: list.length, totalPages: 1 });
    }
    if (method === 'DELETE') {
      state.notifications.forEach((n) => state.deletedNotifications.add(n.id));
      return noContent();
    }
  }
  if (p === '/mobile/me/notifications/read' && method === 'POST') {
    state.notifications.forEach((n) => (n.read = true));
    return noContent();
  }
  if ((m = p.match(/^\/mobile\/me\/notifications\/(\d+)(\/read)?$/))) {
    const id = Number(m[1]);
    if (method === 'DELETE') {
      state.deletedNotifications.add(id);
      return noContent();
    }
    if (method === 'POST') {
      const n = state.notifications.find((x) => x.id === id);
      if (n) n.read = true;
      return noContent();
    }
  }

  // 구독
  if (p === '/mobile/players/3784') return ok({ ...PLAYER_339, playerId: 3784, playerName: 'Deft' });
  // 기록 탭도 첫 렌더에 함께 받는다(탭 전환에 서버 왕복이 없다) — 3784 는 만난 선수가 있는 솔랭(합성), 월즈는 평점 없음으로 준다.
  if (p === '/mobile/players/3784/solo-rank') {
    // 만난 선수가 있는 경우 — 녹화·fixture 모두 비어 있어 합성한다(필드는 `PlayerMet` 매퍼가 읽는 것).
    const base = pkg('player/fixtures/player-solo-rank.json');
    const met = (id, name) => ({ playerId: id, playerName: name, playerImageUrl: null, teamCode: 'T1', teamImageUrl: null, sameTeamGames: 1, sameTeamWins: 1, opponentGames: 2, opponentWins: 1, opponentLosses: 1, lastMetAt: '2026-12-07T10:00:00Z' });
    return ok({ ...base, metPlayers: [met(339, 'Canna'), met(3785, 'Faker')] });
  }
  if (p === '/mobile/players/3784/worlds') {
    const rec = JSON.parse(readFileSync(join(here, 'recorded', 'GET_api_mobile_players_339_worlds___dab0f651.json'), 'utf8'));
    return ok({ ...rec, rating: null });
  }
  if (p === '/mobile/me/notification-subscriptions') {
    if (method === 'GET') return ok(state.teamSubs);
    if (method === 'POST') return ok({ ...(body ?? {}) });
  }
  if (p === '/mobile/me/notification-subscriptions/available-teams') return ok(pkg('subscription/fixtures/available-teams.json'));
  if ((m = p.match(/^\/mobile\/me\/notification-subscriptions\/(\d+)$/))) return method === 'DELETE' ? noContent() : ok({ teamId: Number(m[1]), ...(body ?? {}) });
  if (p === '/mobile/me/player-subscriptions') {
    if (method === 'GET') return ok(state.playerSubs);
    if (method === 'POST') return ok({ ...(body ?? {}) });
  }
  if (p === '/mobile/me/player-subscriptions/available-players') return ok(pkg('subscription/fixtures/available-players.json'));
  if ((m = p.match(/^\/mobile\/me\/player-subscriptions\/(\d+)$/))) return method === 'DELETE' ? noContent() : ok({ playerId: Number(m[1]), ...(body ?? {}) });

  // 경기 알림
  if (p === '/mobile/me/match-subscriptions') {
    if (method === 'GET') return ok([...state.alarms.entries()].map(([matchId, d]) => ({ matchId, ...d })));
    if (method === 'POST') {
      state.alarms.set(String(body?.matchId), body ?? {});
      return ok({ ...(body ?? {}) });
    }
  }
  if ((m = p.match(/^\/mobile\/me\/match-subscriptions\/(\d+)$/))) {
    const id = m[1];
    if (method === 'GET') return state.alarms.has(id) ? ok({ matchId: id, ...state.alarms.get(id) }) : { status: 404, body: { message: 'none' } };
    if (method === 'PUT') {
      state.alarms.set(id, body ?? {});
      return ok({ matchId: id, ...(body ?? {}) });
    }
    if (method === 'DELETE') {
      state.alarms.delete(id);
      return noContent();
    }
  }

  // 글 194 의 댓글 — 기록본은 비어 있어 댓글 좋아요·표시 경로를 e2e 가 한 번도 못 탔다. 한 건을 고정으로 준다.
  if (method === 'GET' && /^\/mobile\/community\/posts\/194\/comments$/.test(p)) {
    return ok({
      comments: [
        {
          id: 7001,
          parentId: null,
          status: 'VISIBLE',
          body: 'e2e 댓글입니다',
          author: { memberId: 2, nickname: '댓글러', profileImageUrl: null, teamId: null, teamCode: null, teamImageUrl: null },
          mentionNickname: null,
          likeCount: 0,
          liked: false,
          mine: false,
          edited: false,
          createdAt: '2026-11-20T09:00:00',
        },
      ],
      nextCursor: null,
    });
  }

  // 내 커뮤니티 활동
  if ((m = p.match(/^\/mobile\/me\/community\/(posts|scraps|likes|comments)$/))) {
    if (m[1] === 'comments') return ok({ comments: [], nextCursor: null });
    return ok(pkg('community/fixtures/post-list.json'));
  }

  // 커뮤니티 쓰기
  if (method === 'POST' && (m = p.match(/^\/mobile\/community\/posts\/(\d+)\/like$/))) {
    if (!loggedIn) return unauthorized;
    const cur = state.liked.get(m[1]) ?? { liked: false, likeCount: 3 };
    const next = { liked: !cur.liked, likeCount: cur.likeCount + (cur.liked ? -1 : 1) };
    state.liked.set(m[1], next);
    return ok(next);
  }
  if (method === 'POST' && (m = p.match(/^\/mobile\/community\/posts\/(\d+)\/scrap$/))) {
    if (!loggedIn) return unauthorized;
    const on = !state.scrapped.has(m[1]);
    on ? state.scrapped.add(m[1]) : state.scrapped.delete(m[1]);
    return ok({ scrapped: on });
  }
  if (method === 'POST' && /^\/mobile\/community\/posts\/\d+\/notification$/.test(p)) return loggedIn ? ok({ enabled: false }) : unauthorized;
  if (method === 'POST' && /^\/mobile\/community\/posts\/\d+\/view$/.test(p)) return noContent();
  if (method === 'POST' && /^\/mobile\/community\/posts\/\d+\/comments$/.test(p)) return loggedIn ? ok({ id: 9001 }, 201) : unauthorized;
  if (method === 'POST' && (m = p.match(/^\/mobile\/community\/comments\/(\d+)\/like$/))) {
    if (!loggedIn) return unauthorized;
    const cur = state.commentLikes.get(m[1]) ?? { liked: false, likeCount: 0 };
    const next = { liked: !cur.liked, likeCount: cur.likeCount + (cur.liked ? -1 : 1) };
    state.commentLikes.set(m[1], next);
    return ok(next);
  }
  if (method === 'POST' && /^\/mobile\/community\/posts\/\d+\/poll\/vote$/.test(p)) return loggedIn ? ok(pkgPoll(body?.optionId)) : unauthorized;
  if (method === 'POST' && p === '/mobile/community/posts') return loggedIn ? ok({ id: 9100 }, 201) : unauthorized;
  if (method === 'POST' && p === '/mobile/community/reports') return loggedIn ? noContent() : unauthorized;
  if (method === 'POST' && p === '/mobile/community/blocks') return loggedIn ? noContent() : unauthorized;
  if ((method === 'PUT' || method === 'DELETE') && /^\/mobile\/community\/(posts|comments)\/\d+$/.test(p)) return loggedIn ? noContent() : unauthorized;
  if (method === 'GET' && p === '/mobile/community/link-preview') {
    const url = query.get('url') ?? '';
    return ok({ url, title: '미리보기 제목', description: '설명', imageUrl: null, siteName: 'e2e' });
  }

  // 평점 쓰기
  if ((method === 'PUT' || method === 'DELETE') && /^\/mobile\/live\/games\/\d+\/participants\/\d+\/my-rating$/.test(p)) {
    if (!loggedIn) return unauthorized;
    const key = p.replace('/my-rating', '');
    if (method === 'PUT') {
      state.myRatings.set(key, { rating: body?.rating ?? 0, comment: body?.comment ?? null });
      return ok({ ratingId: 1, ...(body ?? {}) });
    }
    state.myRatings.delete(key);
    return noContent();
  }

  // 커뮤니티 목록의 다음 페이지(커서) — 더 없다고 답해 무한 스크롤이 끝나게 한다.
  if (method === 'GET' && p === '/mobile/community/posts' && query.has('cursor')) return ok({ posts: [], nextCursor: null, boardViewer: null });

  // 일정 목록의 이전/다음 페이지(커서) — 더 없다고 답해 무한 스크롤이 끝나게 한다.
  if (method === 'GET' && p === '/mobile/matches' && (query.has('before') || query.has('after'))) {
    return ok({ league: query.get('league') ?? 'ALL', teamId: null, matches: [], nextCursor: null, hasNext: false, prevCursor: null, hasPrev: false });
  }

  return null;
}

function pkgPoll(optionId) {
  return { id: 1, question: '투표', multiple: false, resultsAlwaysVisible: true, totalVotes: 1, myVotes: [optionId], options: [{ id: optionId, text: '선택', voteCount: 1 }] };
}

/** 녹화한 평점 상세에 지금까지 저장한 내 평점을 얹는다(저장 → 화면 다시 그림 흐름이 이어지게). */
export function patchRecorded(path, json, loggedIn) {
  // 일정 목록 녹화본(2026 월즈)은 전부 끝난 경기다. 일정 행은 예정 경기에만 알림 벨을 달므로(목업 v3),
  // 마지막 경기(결승)를 예정으로 돌려 벨·알림 시트 흐름을 검증할 수 있게 한다.
  if (path === '/api/mobile/matches') {
    try {
      const d = JSON.parse(json);
      const last = d.matches?.at(-1);
      if (last) {
        last.matchStatus = 'unstarted';
        last.blueTeam.score = 0;
        last.redTeam.score = 0;
      }
      return JSON.stringify(d);
    } catch {
      return json;
    }
  }
  const m =path.replace(/^\/api/, '').match(/^(\/mobile\/live\/games\/\d+\/participants\/\d+)\/ratings$/);
  if (!m || !loggedIn) return json;
  const mine = state.myRatings.get(m[1]);
  if (!mine) return json;
  try {
    const d = JSON.parse(json);
    return JSON.stringify({ ...d, myRating: { ratingId: 1, ...mine } });
  } catch {
    return json;
  }
}
