import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';

import { fetchMyComments, fetchMyPosts, fetchScraps } from '../index.server';

type Call = { url: string; auth: string | undefined };

const realFetch = globalThis.fetch;
let calls: Call[];
let reply: () => Response;

beforeEach(() => {
  calls = [];
  reply = () => new Response('{}', { status: 200 });
  globalThis.fetch = (async (url: unknown, init: RequestInit = {}) => {
    const headers = init.headers as Record<string, string>;
    calls.push({ url: String(url), auth: headers.Authorization });
    return reply();
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

const last = () => calls[calls.length - 1]!;

describe('내 활동 조회 — Dart community_activity_repository 와 같은 계약', () => {
  it('스크랩은 scrapId 커서 페이지를 파싱하고 Authorization 을 싣는다', async () => {
    reply = () =>
      Response.json({
        items: [
          {
            scrapId: 12,
            post: { id: 42, title: '제목', bodyPreview: '', author: null, viewCount: 0, likeCount: 0, commentCount: 0, edited: false, createdAt: '2026-08-26T21:00:00' },
          },
        ],
        nextCursor: 12,
      });
    const r = await fetchScraps({}, { token: 'test-jwt' });

    assert.equal(new URL(last().url).pathname, '/api/mobile/me/community/scraps');
    assert.equal(last().auth, 'Bearer test-jwt');
    assert.ok(r.ok);
    assert.equal(r.value.items.length, 1);
    assert.equal(r.value.items[0]!.scrapId, 12);
    assert.equal(r.value.items[0]!.post.id, 42);
  });

  it('cursor 는 숫자 쿼리 파라미터로 실린다', async () => {
    reply = () => Response.json({ items: [], nextCursor: null });
    await fetchScraps({ cursor: 12 });
    assert.equal(new URL(last().url).searchParams.get('cursor'), '12');
  });

  it('내 글은 게시글 페이지 형태로 파싱한다', async () => {
    reply = () => Response.json({ posts: [], nextCursor: null });
    const r = await fetchMyPosts();

    assert.equal(new URL(last().url).pathname, '/api/mobile/me/community/posts');
    assert.ok(r.ok);
    assert.deepEqual(r.value.posts, []);
  });

  it('내 댓글은 postId·postTitle 을 포함해 파싱한다', async () => {
    reply = () =>
      Response.json({
        comments: [{ id: 9, postId: 3, postTitle: '원글 제목', body: '...', likeCount: 1, createdAt: '2026-08-26T21:00:00' }],
        nextCursor: 9,
      });
    const r = await fetchMyComments();

    assert.equal(new URL(last().url).pathname, '/api/mobile/me/community/comments');
    assert.ok(r.ok);
    assert.equal(r.value.comments[0]!.postId, 3);
    assert.equal(r.value.comments[0]!.postTitle, '원글 제목');
  });

  it('실패 응답은 throw 가 아니라 Result 실패로 돌려준다(Dart 의 error 채움에 해당)', async () => {
    reply = () => new Response('{}', { status: 500 });
    const server = await fetchMyPosts();
    assert.ok(!server.ok);
    assert.equal(server.failure.kind, 'server');

    reply = () => new Response('{}', { status: 401 });
    const unauth = await fetchMyComments();
    assert.ok(!unauth.ok);
    assert.equal(unauth.failure.kind, 'unauthorized');
  });
});
