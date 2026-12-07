import assert from 'node:assert/strict';
import test from 'node:test';

import { toMyCommentPage, toScrapPage } from './mappers';

const dartPost = (id: number) => ({
  id,
  title: '제목',
  bodyPreview: '',
  author: null,
  viewCount: 0,
  likeCount: 0,
  commentCount: 0,
  edited: false,
  createdAt: '2026-08-26T21:00:00',
});

test('Dart 입력 그대로: 스크랩 페이지는 scrapId 와 nextCursor 를 담고 글 id 는 post 의 것이다', () => {
  const page = toScrapPage({ items: [{ scrapId: 12, post: dartPost(42) }], nextCursor: 12 });

  assert.equal(page.items[0]!.scrapId, 12);
  assert.equal(page.items[0]!.post.id, 42);
  assert.equal(page.nextCursor, 12);
});

test('Dart 입력 그대로: 게시판 키가 없는 응답(구버전 서버)은 전체 게시판 모양이다', () => {
  const page = toMyCommentPage({
    comments: [
      { id: 9, postId: 3, postTitle: '원글 제목', body: '내가 쓴 댓글', likeCount: 1, createdAt: '2026-08-26T21:00:00' },
    ],
    nextCursor: 9,
  });

  assert.equal(page.comments[0]!.postId, 3);
  assert.equal(page.comments[0]!.postTitle, '원글 제목');
  assert.equal(page.nextCursor, 9);
  assert.equal(page.comments[0]!.boardTeamId, null);
  assert.equal(page.comments[0]!.boardTeamCode, null);
});

test('Dart 입력 그대로: 한 목록에 섞인 팀 게시판·전체 게시판 댓글이 줄마다 구분된다', () => {
  const page = toMyCommentPage({
    comments: [
      { id: 9, postId: 3, postTitle: '팀 게시판 원글', boardTeamId: 23, boardTeamCode: 'GEN', body: '내가 쓴 댓글', likeCount: 1, createdAt: '2026-08-26T21:00:00' },
      { id: 8, postId: 2, postTitle: '전체 게시판 원글', boardTeamId: null, boardTeamCode: null, body: '또 하나', likeCount: 0, createdAt: '2026-08-26T20:00:00' },
    ],
  });

  assert.equal(page.comments[0]!.boardTeamId, 23);
  assert.equal(page.comments[0]!.boardTeamCode, 'GEN');
  assert.equal(page.comments[1]!.boardTeamId, null);
  assert.equal(page.comments[1]!.boardTeamCode, null);
  assert.equal(page.nextCursor, null);
});
