// 내 활동 매퍼 경계 테스트 — 뮤테이션 테스트에서 살아남은 분기를 고정한다.
import assert from 'node:assert/strict';
import test from 'node:test';

import { toMyComment, toMyCommentPage, toMyPostPage, toScrapItem, toScrapPage } from './mappers';

test('내 댓글: 빈 객체는 전부 기본값', () => {
  assert.deepEqual(toMyComment({}), {
    id: 0,
    postId: 0,
    postTitle: '',
    body: '',
    likeCount: 0,
    createdAt: null,
    boardTeamId: null,
    boardTeamCode: null,
  });
});

test('내 댓글: 값이 있으면 그대로, 팀 코드 빈 문자열은 값이다', () => {
  const c = toMyComment({
    id: 3,
    postId: 9,
    postTitle: 't',
    body: 'b',
    likeCount: 2,
    createdAt: '2026-12-07T00:00:00Z',
    boardTeamId: 4,
    boardTeamCode: '',
  });
  assert.equal(c.id, 3);
  assert.equal(c.postId, 9);
  assert.equal(c.postTitle, 't');
  assert.equal(c.body, 'b');
  assert.equal(c.likeCount, 2);
  assert.equal(c.createdAt?.toISOString(), '2026-12-07T00:00:00.000Z');
  assert.equal(c.boardTeamId, 4);
  assert.equal(c.boardTeamCode, '');
});

test('페이지: 객체가 아니면 종류별 메시지로 던진다', () => {
  assert.throws(() => toMyPostPage(null), { name: 'TypeError', message: /MyPostPage/ });
  assert.throws(() => toMyCommentPage([]), { name: 'TypeError', message: /MyCommentPage/ });
  assert.throws(() => toScrapPage('x'), { name: 'TypeError', message: /ScrapPage/ });
  assert.throws(() => toScrapItem(1), { name: 'TypeError', message: /ScrapItem: 객체/ });
});

test('페이지: 빈 객체는 빈 목록 + 커서 null', () => {
  assert.deepEqual(toMyPostPage({}), { posts: [], nextCursor: null });
  assert.deepEqual(toMyCommentPage({}), { comments: [], nextCursor: null });
  assert.deepEqual(toScrapPage({}), { items: [], nextCursor: null });
});

test('페이지: 커서 0 은 값이고, 항목이 아닌 원소는 건너뛴다', () => {
  assert.equal(toMyPostPage({ posts: [{ id: 1 }, null, 2], nextCursor: 0 }).posts.length, 1);
  assert.equal(toMyPostPage({ nextCursor: 0 }).nextCursor, 0);
  assert.equal(toMyCommentPage({ comments: [{ id: 5 }, 'x'], nextCursor: 7 }).comments[0]?.id, 5);
});

test('스크랩: post 가 객체가 아니면 post 메시지로 던지고, scrapId 기본값은 0', () => {
  assert.throws(() => toScrapItem({ scrapId: 1 }), { name: 'TypeError', message: /post 가 없다/ });
  assert.throws(() => toScrapItem({ post: 'x' }), TypeError);
  const s = toScrapItem({ post: { id: 4 } });
  assert.equal(s.scrapId, 0);
  assert.equal(s.post.id, 4);
  assert.equal(toScrapPage({ items: [{ scrapId: 8, post: { id: 1 } }, 'x'] }).items.length, 1);
  // post 없는 항목은 건너뛰지 않고 페이지 전체가 파싱 실패다(설계 — toScrapItem 주석).
  assert.throws(() => toScrapPage({ items: [{ scrapId: 9 }] }), TypeError);
});
