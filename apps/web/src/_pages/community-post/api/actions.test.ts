import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness([
  'blockMember',
  'createComment',
  'deleteComment',
  'deletePost',
  'fetchComments',
  'reportTarget',
  'toggleCommentLike',
  'togglePostLike',
  'togglePostNotification',
  'togglePostScrap',
  'updateComment',
  'votePoll',
]);

const load = () => import('./actions');
const T = { token: 'tok' };

beforeEach(() => resetHarness());

test('좋아요: 성공 값을 그대로 돌려주고 토큰을 싣는다', async () => {
  const a = await load();
  harness.impl.togglePostLike = () => okOf({ liked: true, count: 3 });
  assert.deepEqual(await a.likeAction(7), { kind: 'ok', value: { liked: true, count: 3 } });
  assert.deepEqual(harness.calls, [{ name: 'togglePostLike', args: [7, T] }]);
});

test('스크랩: 성공 값 전달', async () => {
  const a = await load();
  harness.impl.togglePostScrap = () => okOf(true);
  assert.deepEqual(await a.scrapAction(7), { kind: 'ok', value: true });
  assert.deepEqual(harness.calls, [{ name: 'togglePostScrap', args: [7, T] }]);
});

test('토큰이 필요한 액션은 비로그인이면 서버를 부르지 않고 unauthorized', async () => {
  const a = await load();
  resetHarness(null);
  const results = [
    await a.likeAction(1),
    await a.scrapAction(1),
    await a.commentAction(1, 'hi'),
    await a.voteAction(1, 2),
    await a.notificationAction(1),
    await a.commentLikeAction(1),
    await a.updateCommentAction(1, 2, 'x'),
    await a.deleteCommentAction(1, 2),
    await a.deletePostAction(1),
    await a.reportAction({ targetType: 'POST', targetId: 1, reason: 'SPAM', detail: null } as never),
    await a.blockAction(1, 2),
  ];
  for (const r of results) assert.deepEqual(r, { kind: 'unauthorized' });
  assert.equal(harness.calls.length, 0);
});

test('서버 401 은 unauthorized, 나머지 실패는 failed — 각 액션', async () => {
  const a = await load();
  const cases: Array<[string, () => Promise<unknown>]> = [
    ['togglePostLike', () => a.likeAction(1)],
    ['togglePostScrap', () => a.scrapAction(1)],
    ['createComment', () => a.commentAction(1, 'x')],
    ['votePoll', () => a.voteAction(1, 2)],
    ['togglePostNotification', () => a.notificationAction(1)],
    ['toggleCommentLike', () => a.commentLikeAction(1)],
    ['updateComment', () => a.updateCommentAction(1, 2, 'x')],
    ['deleteComment', () => a.deleteCommentAction(1, 2)],
    ['deletePost', () => a.deletePostAction(1)],
    ['blockMember', () => a.blockAction(1, 2)],
  ];
  for (const [name, run] of cases) {
    harness.impl[name] = () => failOf('unauthorized', 401);
    assert.deepEqual(await run(), { kind: 'unauthorized' }, name);
    harness.impl[name] = () => failOf('server', 500);
    assert.deepEqual(await run(), { kind: 'failed' }, name);
    harness.impl[name] = () => failOf('network');
    assert.deepEqual(await run(), { kind: 'failed' }, name);
  }
  assert.deepEqual(harness.revalidated, []);
});

test('댓글 작성: 본문을 다듬어 보내고 성공하면 상세를 다시 그린다', async () => {
  const a = await load();
  harness.impl.createComment = () => okOf(99);
  assert.deepEqual(await a.commentAction(5, '  안녕  '), { kind: 'ok', value: 99 });
  assert.deepEqual(harness.calls, [{ name: 'createComment', args: [5, { body: '안녕' }, T] }]);
  assert.deepEqual(harness.revalidated, ['/community/post/5']);
});

test('댓글 작성: 답글이면 replyToCommentId 를 싣는다(0 도 값이다)', async () => {
  const a = await load();
  harness.impl.createComment = () => okOf(1);
  await a.commentAction(5, 'x', 0);
  assert.deepEqual(harness.calls[0]?.args, [5, { body: 'x', replyToCommentId: 0 }, T]);
});

test('댓글 작성: 빈 본문·공백은 서버를 부르지 않고 failed', async () => {
  const a = await load();
  assert.deepEqual(await a.commentAction(5, ''), { kind: 'failed' });
  assert.deepEqual(await a.commentAction(5, ' \n\t '), { kind: 'failed' });
  assert.equal(harness.calls.length, 0);
});

test('댓글 작성: 빈 본문은 비로그인보다 먼저 failed', async () => {
  const a = await load();
  resetHarness(null);
  assert.deepEqual(await a.commentAction(5, ' '), { kind: 'failed' });
});

test('투표: 서버가 준 Poll 로 교체할 값을 돌려준다', async () => {
  const a = await load();
  const poll = { id: 1 };
  harness.impl.votePoll = () => okOf(poll);
  assert.deepEqual(await a.voteAction(3, 8), { kind: 'ok', value: poll });
  assert.deepEqual(harness.calls, [{ name: 'votePoll', args: [3, 8, T] }]);
});

test('알림 토글·댓글 추천: 값을 그대로 전달', async () => {
  const a = await load();
  harness.impl.togglePostNotification = () => okOf(false);
  harness.impl.toggleCommentLike = () => okOf({ liked: false, count: 0 });
  assert.deepEqual(await a.notificationAction(4), { kind: 'ok', value: false });
  assert.deepEqual(await a.commentLikeAction(9), { kind: 'ok', value: { liked: false, count: 0 } });
  assert.deepEqual(harness.calls, [
    { name: 'togglePostNotification', args: [4, T] },
    { name: 'toggleCommentLike', args: [9, T] },
  ]);
});

test('댓글 수정: 다듬어 보내고 성공하면 다시 그린다', async () => {
  const a = await load();
  harness.impl.updateComment = () => okOf(null);
  assert.deepEqual(await a.updateCommentAction(5, 6, ' 수정 '), { kind: 'ok', value: true });
  assert.deepEqual(harness.calls, [{ name: 'updateComment', args: [6, '수정', T] }]);
  assert.deepEqual(harness.revalidated, ['/community/post/5']);
});

test('댓글 수정: 빈 본문은 failed 이고 서버를 부르지 않는다', async () => {
  const a = await load();
  assert.deepEqual(await a.updateCommentAction(5, 6, '   '), { kind: 'failed' });
  assert.equal(harness.calls.length, 0);
});

test('댓글 삭제: 성공하면 다시 그리고 실패하면 그리지 않는다', async () => {
  const a = await load();
  harness.impl.deleteComment = () => okOf(null);
  assert.deepEqual(await a.deleteCommentAction(5, 6), { kind: 'ok', value: true });
  assert.deepEqual(harness.calls, [{ name: 'deleteComment', args: [6, T] }]);
  assert.deepEqual(harness.revalidated, ['/community/post/5']);
});

test('글 삭제: 성공해도 revalidate 하지 않는다(목록으로 돌아간다)', async () => {
  const a = await load();
  harness.impl.deletePost = () => okOf(null);
  assert.deepEqual(await a.deletePostAction(5), { kind: 'ok', value: true });
  assert.deepEqual(harness.calls, [{ name: 'deletePost', args: [5, T] }]);
  assert.deepEqual(harness.revalidated, []);
});

test('차단: 성공하면 상세를 다시 그린다', async () => {
  const a = await load();
  harness.impl.blockMember = () => okOf(null);
  assert.deepEqual(await a.blockAction(5, 77), { kind: 'ok', value: true });
  assert.deepEqual(harness.calls, [{ name: 'blockMember', args: [77, T] }]);
  assert.deepEqual(harness.revalidated, ['/community/post/5']);
});

test('신고: 상세를 200자로 자르고 앞뒤 공백을 지운다', async () => {
  const a = await load();
  harness.impl.reportTarget = () => okOf(null);
  const input = { targetType: 'POST', targetId: 5, reason: 'SPAM', detail: `  ${'가'.repeat(250)}  ` } as never;
  assert.deepEqual(await a.reportAction(input), { kind: 'ok', value: true });
  const sent = harness.calls[0]?.args[0] as { detail: string; targetId: number; reason: string };
  assert.equal(sent.detail, '가'.repeat(200));
  assert.equal(sent.targetId, 5);
  assert.equal(sent.reason, 'SPAM');
});

test('신고: detail 이 null 이면 null 로 보낸다', async () => {
  const a = await load();
  harness.impl.reportTarget = () => okOf(null);
  await a.reportAction({ targetType: 'POST', targetId: 5, reason: 'SPAM', detail: null } as never);
  assert.equal((harness.calls[0]?.args[0] as { detail: unknown }).detail, null);
});

test('신고: 기타 사유는 상세가 필수(null·공백 모두 failed)', async () => {
  const a = await load();
  for (const detail of [null, '', '   ']) {
    assert.deepEqual(
      await a.reportAction({ targetType: 'POST', targetId: 5, reason: 'ETC', detail } as never),
      { kind: 'failed' },
    );
  }
  assert.equal(harness.calls.length, 0);
});

test('신고: 같은 대상 재신고(409)는 접수된 것으로 본다', async () => {
  const a = await load();
  harness.impl.reportTarget = () => failOf('server', 409);
  const input = { targetType: 'POST', targetId: 5, reason: 'SPAM', detail: null } as never;
  assert.deepEqual(await a.reportAction(input), { kind: 'ok', value: true });
  harness.impl.reportTarget = () => failOf('server', 500);
  assert.deepEqual(await a.reportAction(input), { kind: 'failed' });
  harness.impl.reportTarget = () => failOf('unauthorized', 401);
  assert.deepEqual(await a.reportAction(input), { kind: 'unauthorized' });
});

test('댓글 더 보기: 로그인이면 토큰을 싣고 no-store', async () => {
  const a = await load();
  harness.impl.fetchComments = () => okOf({ comments: [{ id: 1 }], nextCursor: 4 });
  assert.deepEqual(await a.moreCommentsAction(5, 3), { kind: 'ok', value: { comments: [{ id: 1 }], nextCursor: 4 } });
  assert.deepEqual(harness.calls, [{ name: 'fetchComments', args: [5, { cursor: 3 }, { token: 'tok', cache: 'no-store' }] }]);
});

test('댓글 더 보기: 비로그인도 받되 토큰 없이 no-store, 실패는 failed', async () => {
  const a = await load();
  resetHarness(null);
  harness.impl.fetchComments = () => failOf('unauthorized', 401);
  assert.deepEqual(await a.moreCommentsAction(5, 3), { kind: 'failed' });
  assert.deepEqual(harness.calls, [{ name: 'fetchComments', args: [5, { cursor: 3 }, { cache: 'no-store' }] }]);
});
