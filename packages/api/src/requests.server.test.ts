import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';

import {
  SEARCH_MIN_LENGTH,
  addPlayerSubscription,
  addTeamSubscription,
  blockMember,
  createComment,
  createPost,
  deleteAllNotifications,
  deleteComment,
  deleteMyRating,
  deletePost,
  fetchAvailablePlayers,
  fetchComments,
  fetchGameRatings,
  fetchMatchSubscriptionStatus,
  fetchMyComments,
  fetchMyPosts,
  fetchMyRatings,
  fetchNotifications,
  fetchPlayerRatingDetail,
  fetchPosts,
  fetchQuietHours,
  fetchRecentRatings,
  fetchScraps,
  fetchShortsPage,
  markAllNotificationsRead,
  markNotificationRead,
  reportTarget,
  saveMyRating,
  searchPosts,
  sendPlayerCheer,
  setPlayerSubscriptionAlarm,
  setTeamSubscriptionAlarm,
  subscribeMatch,
  subscribePlayer,
  unsubscribeMatch,
  updateComment,
  updateMatchAlarms,
  updatePlayerAlarm,
  updatePost,
  updateQuietHours,
} from './index.server';

type Call = { url: string; method: string; body: unknown; auth: string | undefined };

const realFetch = globalThis.fetch;
let calls: Call[];
let reply: () => Response;

beforeEach(() => {
  calls = [];
  reply = () => new Response('{}', { status: 200 });
  globalThis.fetch = (async (url: unknown, init: RequestInit = {}) => {
    const headers = init.headers as Record<string, string>;
    calls.push({
      url: String(url),
      method: String(init.method),
      body: typeof init.body === 'string' ? JSON.parse(init.body) : undefined,
      auth: headers.Authorization,
    });
    return reply();
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

const path = (u: string) => {
  const x = new URL(u);
  return x.pathname + x.search;
};
const last = () => calls[calls.length - 1]!;
const noContent = () => new Response(null, { status: 204 });
const fail = (status: number) => () => new Response('err', { status });

describe('커뮤니티 목록·검색 쿼리', () => {
  it('fetchPosts 는 기본 size 20 이고 선택 인자만 싣는다', async () => {
    await fetchPosts();
    assert.equal(path(last().url), '/api/mobile/community/posts?size=20');
    await fetchPosts({ cursor: 0, size: 5, boardTeamId: 0 });
    assert.equal(path(last().url), '/api/mobile/community/posts?size=5&cursor=0&boardTeamId=0');
    assert.equal(last().method, 'GET');
  });

  it('fetchComments 는 기본 size 50 이고 cursor 는 있을 때만', async () => {
    await fetchComments(7);
    assert.equal(path(last().url), '/api/mobile/community/posts/7/comments?size=50');
    await fetchComments(7, { cursor: 9, size: 10 });
    assert.equal(path(last().url), '/api/mobile/community/posts/7/comments?size=10&cursor=9');
  });

  it('searchPosts 는 q 를 인코딩하고 기본 size 20', async () => {
    assert.equal(SEARCH_MIN_LENGTH, 2);
    await searchPosts({ q: '탑 라인&' });
    const u = new URL(last().url);
    assert.equal(u.pathname, '/api/mobile/community/posts/search');
    assert.equal(u.searchParams.get('q'), '탑 라인&');
    assert.equal(u.searchParams.get('size'), '20');
    assert.equal(u.searchParams.has('cursor'), false);
    await searchPosts({ q: 'ab', cursor: 3, size: 1 });
    assert.equal(new URL(last().url).searchParams.get('cursor'), '3');
    assert.equal(new URL(last().url).searchParams.get('size'), '1');
  });

  it('내 활동 목록은 경로별로 갈리고 기본 size 20', async () => {
    await fetchMyPosts();
    assert.equal(path(last().url), '/api/mobile/me/community/posts?size=20');
    await fetchMyComments({ cursor: 4, size: 2 });
    assert.equal(path(last().url), '/api/mobile/me/community/comments?size=2&cursor=4');
    await fetchScraps({ cursor: 0 });
    assert.equal(path(last().url), '/api/mobile/me/community/scraps?size=20&cursor=0');
  });
});

describe('커뮤니티 쓰기 본문', () => {
  it('createComment 는 답글 대상이 없으면 키를 싣지 않는다', async () => {
    reply = () => Response.json({ id: 42 });
    const r = await createComment(5, { body: 'hi' }, { token: 't' });
    assert.deepEqual(last().body, { body: 'hi' });
    assert.equal(last().auth, 'Bearer t');
    assert.equal(last().method, 'POST');
    assert.deepEqual(r, { ok: true, value: 42 });
    await createComment(5, { body: 'hi', replyToCommentId: 0 });
    assert.deepEqual(last().body, { body: 'hi', replyToCommentId: 0 });
  });

  it('createPost 는 기본값을 채우고 poll 이 없으면 키를 싣지 않는다', async () => {
    reply = () => Response.json({ id: 9 });
    const r = await createPost({ title: 'T', body: 'B' });
    assert.deepEqual(last().body, {
      boardTeamId: null,
      title: 'T',
      body: 'B',
      bodyFormat: 'PLAIN',
      imageUrls: [],
    });
    assert.deepEqual(r, { ok: true, value: 9 });
  });

  it('createPost 는 poll 이 있으면 그대로 싣는다', async () => {
    reply = () => Response.json({ id: 1 });
    const poll = { question: 'q', options: ['a', 'b'] } as never;
    await createPost({ title: 'T', body: 'B', boardTeamId: 3, imageUrls: ['u'], bodyFormat: 'HTML', poll });
    assert.deepEqual(last().body, {
      boardTeamId: 3,
      title: 'T',
      body: 'B',
      bodyFormat: 'HTML',
      imageUrls: ['u'],
      poll,
    });
  });

  it('createPost 응답에 id 가 없으면 0', async () => {
    reply = () => Response.json({});
    assert.deepEqual(await createPost({ title: 'T', body: 'B' }), { ok: true, value: 0 });
  });

  it('updatePost 는 기본값으로 전체 필드를 PUT 한다', async () => {
    reply = noContent;
    const r = await updatePost(3, { title: 'T', body: 'B' });
    assert.equal(last().method, 'PUT');
    assert.equal(path(last().url), '/api/mobile/community/posts/3');
    assert.deepEqual(last().body, {
      boardTeamId: null,
      title: 'T',
      body: 'B',
      bodyFormat: 'PLAIN',
      imageUrls: null,
    });
    assert.deepEqual(r, { ok: true, value: undefined });
  });

  it('updateComment 는 204 를 성공으로 보고, 다른 실패는 그대로 돌려준다', async () => {
    reply = noContent;
    assert.deepEqual(await updateComment(8, 'x'), { ok: true, value: undefined });
    assert.deepEqual(last().body, { body: 'x' });
    assert.equal(path(last().url), '/api/mobile/community/comments/8');
    reply = fail(403);
    const r = await updateComment(8, 'x');
    assert.equal(r.ok, false);
  });

  it('삭제는 DELETE 이고 204 를 성공으로 본다', async () => {
    reply = noContent;
    assert.deepEqual(await deletePost(1), { ok: true, value: undefined });
    assert.equal(last().method, 'DELETE');
    assert.equal(path(last().url), '/api/mobile/community/posts/1');
    assert.deepEqual(await deleteComment(2), { ok: true, value: undefined });
    assert.equal(path(last().url), '/api/mobile/community/comments/2');
  });

  it('reportTarget 은 detail 이 없으면 null 로 싣는다', async () => {
    reply = noContent;
    await reportTarget({ targetType: 'POST', targetId: 4, reason: 'SPAM' });
    assert.deepEqual(last().body, { targetType: 'POST', targetId: 4, reason: 'SPAM', detail: null });
    assert.equal(path(last().url), '/api/mobile/community/reports');
    await reportTarget({ targetType: 'COMMENT', targetId: 5, reason: 'ETC', detail: '사유' });
    assert.equal((last().body as { detail: string }).detail, '사유');
  });

  it('blockMember', async () => {
    reply = noContent;
    assert.deepEqual(await blockMember(77), { ok: true, value: undefined });
    assert.deepEqual(last().body, { memberId: 77 });
    assert.equal(path(last().url), '/api/mobile/community/blocks');
  });
});

describe('경기 알림', () => {
  it('subscribeMatch 는 matchId 와 알림 플래그를 합쳐 POST 하고 빈 응답을 성공으로 본다', async () => {
    reply = noContent;
    const r = await subscribeMatch('m/1', { start: true, end: false } as never);
    assert.equal(last().method, 'POST');
    assert.equal(path(last().url), '/api/mobile/me/match-subscriptions');
    assert.equal((last().body as { matchId: string }).matchId, 'm/1');
    assert.deepEqual(r, { ok: true, value: undefined });
  });

  it('updateMatchAlarms 는 matchId 를 경로에 인코딩한다', async () => {
    reply = noContent;
    await updateMatchAlarms('a b/c', {} as never);
    assert.equal(last().method, 'PUT');
    assert.equal(last().url.endsWith('/match-subscriptions/a%20b%2Fc'), true);
    assert.equal('matchId' in (last().body as object), false);
  });

  it('unsubscribeMatch / fetchMatchSubscriptionStatus 경로', async () => {
    reply = noContent;
    await unsubscribeMatch('x y');
    assert.equal(last().method, 'DELETE');
    assert.equal(last().url.endsWith('/match-subscriptions/x%20y'), true);
    reply = () => Response.json({});
    await fetchMatchSubscriptionStatus('x y');
    assert.equal(last().url.endsWith('/match-subscriptions/x%20y'), true);
  });

  it('실패(noData 가 아닌)는 그대로 돌려준다', async () => {
    reply = fail(500);
    const r = await subscribeMatch('m1', {} as never);
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.failure.kind, 'server');
  });

  it('객체가 아닌 구독 상태 응답은 parse 실패다', async () => {
    reply = () => Response.json([1]);
    const r = await fetchMatchSubscriptionStatus('m1');
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.failure.kind, 'parse');
  });
});

describe('선수 구독·응원', () => {
  it('subscribePlayer 는 playerId 를 본문에 싣고 빈 응답을 성공으로 본다', async () => {
    reply = noContent;
    assert.deepEqual(await subscribePlayer(12), { ok: true, value: undefined });
    assert.deepEqual(last().body, { playerId: 12 });
    assert.equal(path(last().url), '/api/mobile/me/player-subscriptions');
  });

  it('updatePlayerAlarm 은 PUT 으로 알림 설정을 그대로 싣는다', async () => {
    reply = noContent;
    await updatePlayerAlarm(12, { startEnabled: true, endEnabled: false });
    assert.equal(last().method, 'PUT');
    assert.equal(path(last().url), '/api/mobile/me/player-subscriptions/12');
    assert.deepEqual(last().body, { startEnabled: true, endEnabled: false });
  });

  it('구독 실패는 그대로 돌려준다', async () => {
    reply = fail(401);
    const r = await subscribePlayer(1);
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.failure.kind, 'unauthorized');
  });

  it('sendPlayerCheer 는 count 를 싣고 합계·내 응원을 매핑한다', async () => {
    reply = () => Response.json({ cheerTotal: 100, cheerMine: 3 });
    const r = await sendPlayerCheer(5, 3);
    assert.deepEqual(last().body, { count: 3 });
    assert.equal(path(last().url), '/api/mobile/solo-rank/players/5/cheers');
    assert.deepEqual(r, { ok: true, value: { total: 100, mine: 3 } });
  });

  it('sendPlayerCheer 는 숫자가 없으면 0 으로 채운다', async () => {
    reply = () => Response.json({});
    assert.deepEqual(await sendPlayerCheer(5, 1), { ok: true, value: { total: 0, mine: 0 } });
  });
});

describe('구독 설정(lenient)', () => {
  it('available-players 는 page 0·size 200 기본, query·teamId 는 있을 때만', async () => {
    reply = () => Response.json({});
    await fetchAvailablePlayers({});
    const u = new URL(last().url);
    assert.equal(u.searchParams.get('page'), '0');
    assert.equal(u.searchParams.get('size'), '200');
    assert.equal(u.searchParams.has('query'), false);
    assert.equal(u.searchParams.has('teamId'), false);
    await fetchAvailablePlayers({ page: 2, size: 10, query: '페이커', teamId: 0 });
    const v = new URL(last().url);
    assert.equal(v.searchParams.get('page'), '2');
    assert.equal(v.searchParams.get('size'), '10');
    assert.equal(v.searchParams.get('query'), '페이커');
    assert.equal(v.searchParams.get('teamId'), '0');
  });

  it('빈 query 문자열은 싣지 않는다', async () => {
    reply = () => Response.json({});
    await fetchAvailablePlayers({ query: '' });
    assert.equal(new URL(last().url).searchParams.has('query'), false);
  });

  it('noData·parse 실패는 성공으로, 그 밖의 실패는 그대로 돌려준다', async () => {
    reply = noContent;
    assert.deepEqual(await addPlayerSubscription(1), { ok: true, value: undefined });
    reply = () => new Response('not json', { status: 200 });
    assert.deepEqual(await addTeamSubscription(1), { ok: true, value: undefined });
    reply = () => Response.json({ any: 1 });
    assert.deepEqual(await setPlayerSubscriptionAlarm(1, {} as never), { ok: true, value: undefined });
    reply = fail(500);
    const a = await addPlayerSubscription(1);
    assert.equal(a.ok, false);
    reply = fail(401);
    const b = await setTeamSubscriptionAlarm(1, {} as never);
    assert.equal(b.ok, false);
    if (!b.ok) assert.equal(b.failure.kind, 'unauthorized');
  });

  it('요청 형태', async () => {
    reply = noContent;
    await addTeamSubscription(9);
    assert.equal(path(last().url), '/api/mobile/me/notification-subscriptions');
    assert.deepEqual(last().body, { teamId: 9 });
    await setTeamSubscriptionAlarm(9, { a: 1 } as never);
    assert.equal(last().method, 'PUT');
    assert.equal(path(last().url), '/api/mobile/me/notification-subscriptions/9');
    assert.deepEqual(last().body, { a: 1 });
    await setPlayerSubscriptionAlarm(3, { b: 2 } as never);
    assert.equal(path(last().url), '/api/mobile/me/player-subscriptions/3');
    assert.deepEqual(last().body, { b: 2 });
  });
});

describe('알림함', () => {
  it('fetchNotifications 기본 page 0·size 20, type·group 은 있을 때만', async () => {
    reply = () => Response.json({});
    await fetchNotifications();
    assert.equal(path(last().url), '/api/mobile/me/notifications?page=0&size=20');
    await fetchNotifications({ type: 'MATCH', group: 'g', page: 1, size: 5 });
    assert.equal(path(last().url), '/api/mobile/me/notifications?page=1&size=5&type=MATCH&group=g');
  });

  it('markAllNotificationsRead 는 group 을 인코딩해 붙인다', async () => {
    reply = noContent;
    await markAllNotificationsRead();
    assert.equal(path(last().url), '/api/mobile/me/notifications/read');
    assert.equal(last().method, 'POST');
    await markAllNotificationsRead({ group: 'a b&c' });
    assert.equal(path(last().url), '/api/mobile/me/notifications/read?group=a%20b%26c');
  });

  it('개별 읽음·삭제', async () => {
    reply = noContent;
    assert.deepEqual(await markNotificationRead(5), { ok: true, value: undefined });
    assert.equal(path(last().url), '/api/mobile/me/notifications/5/read');
    await deleteAllNotifications();
    assert.equal(last().method, 'DELETE');
    assert.equal(path(last().url), '/api/mobile/me/notifications');
  });
});

describe('쇼츠', () => {
  it('기본값은 latest·size 20·page 0 이고 빈 teamCode 는 싣지 않는다', async () => {
    reply = () => Response.json({});
    await fetchShortsPage();
    assert.equal(path(last().url), '/api/story/videos?sort=latest&size=20&page=0');
    await fetchShortsPage({ teamCode: '' });
    assert.equal(new URL(last().url).searchParams.has('teamCode'), false);
    await fetchShortsPage({ sort: 'popular', size: 3, page: 2, teamCode: 'T1' });
    assert.equal(path(last().url), '/api/story/videos?sort=popular&size=3&page=2&teamCode=T1');
  });
});

describe('평점', () => {
  it('recent 는 기본 size 20', async () => {
    reply = () => Response.json([]);
    await fetchRecentRatings();
    assert.equal(path(last().url), '/api/mobile/ratings/recent?size=20');
    await fetchRecentRatings({ size: 3 });
    assert.equal(path(last().url), '/api/mobile/ratings/recent?size=3');
  });

  it('내 평점 목록·선수 평점 상세 경로와 기본 페이지', async () => {
    reply = () => Response.json({});
    await fetchMyRatings();
    assert.equal(path(last().url), '/api/mobile/me/ratings?page=0&size=20');
    await fetchPlayerRatingDetail({ gameId: 'g/1', participantId: 4 });
    assert.equal(
      path(last().url),
      '/api/mobile/live/games/g%2F1/participants/4/ratings?page=0&size=20',
    );
    await fetchGameRatings('g 1');
    assert.equal(path(last().url), '/api/mobile/live/games/g%201/ratings?teamSide=ALL');
  });

  it('saveMyRating 은 빈 코멘트를 싣지 않는다', async () => {
    reply = () => Response.json({});
    await saveMyRating({ gameId: 'g', participantId: 1, rating: 4.5 });
    assert.deepEqual(last().body, { rating: 4.5 });
    assert.equal(last().method, 'PUT');
    await saveMyRating({ gameId: 'g', participantId: 1, rating: 4, comment: '' });
    assert.deepEqual(last().body, { rating: 4 });
    await saveMyRating({ gameId: 'g', participantId: 1, rating: 4, comment: '굿' });
    assert.deepEqual(last().body, { rating: 4, comment: '굿' });
    assert.equal(path(last().url), '/api/mobile/live/games/g/participants/1/my-rating');
  });

  it('deleteMyRating', async () => {
    reply = noContent;
    assert.deepEqual(await deleteMyRating({ gameId: 'g 1', participantId: 2 }), { ok: true, value: undefined });
    assert.equal(last().method, 'DELETE');
    assert.equal(path(last().url), '/api/mobile/live/games/g%201/participants/2/my-rating');
  });
});

describe('방해금지 시간', () => {
  it('update 는 start·end 를 startTime·endTime 으로 바꿔 PUT 한다', async () => {
    reply = () => Response.json({ enabled: true, startTime: '23:00', endTime: '07:00' });
    await updateQuietHours({ enabled: true, start: '23:00', end: '07:00' } as never);
    assert.equal(last().method, 'PUT');
    assert.equal(path(last().url), '/api/mobile/me/quiet-hours');
    assert.deepEqual(last().body, { enabled: true, startTime: '23:00', endTime: '07:00' });
  });

  it('fetch 는 GET', async () => {
    reply = () => Response.json({});
    await fetchQuietHours({ token: 'abc' });
    assert.equal(last().method, 'GET');
    assert.equal(last().auth, 'Bearer abc');
  });
});
