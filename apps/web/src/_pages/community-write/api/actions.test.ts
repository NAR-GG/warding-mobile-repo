import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness(['createPost', 'fetchLinkPreview', 'fetchUploadSignature', 'updatePost']);

const load = () => import('./actions');
const T = { token: 'tok' };

beforeEach(() => resetHarness());

test('업로드 서명: 성공 값 전달, 비로그인·401·실패 구분', async () => {
  const a = await load();
  harness.impl.fetchUploadSignature = () => okOf({ signature: 's' });
  assert.deepEqual(await a.signUploadAction(), { kind: 'ok', value: { signature: 's' } });
  assert.deepEqual(harness.calls, [{ name: 'fetchUploadSignature', args: [T] }]);
  harness.impl.fetchUploadSignature = () => failOf('unauthorized', 401);
  assert.deepEqual(await a.signUploadAction(), { kind: 'unauthorized' });
  harness.impl.fetchUploadSignature = () => failOf('server', 500);
  assert.deepEqual(await a.signUploadAction(), { kind: 'failed' });
  resetHarness(null);
  assert.deepEqual(await a.signUploadAction(), { kind: 'unauthorized' });
  assert.equal(harness.calls.length, 0);
});

test('글 등록: 제목·본문을 다듬고 기본 포맷은 PLAIN, 투표 기본은 null', async () => {
  const a = await load();
  harness.impl.createPost = () => okOf(12);
  assert.deepEqual(await a.createPostAction({ title: ' 제목 ', body: ' 본문 ', imageUrls: ['u'] }), { kind: 'ok', value: 12 });
  assert.deepEqual(harness.calls, [
    { name: 'createPost', args: [{ title: '제목', body: '본문', bodyFormat: 'PLAIN', imageUrls: ['u'], poll: null }, T] },
  ]);
});

test('글 등록: 빈 제목은 failed', async () => {
  const a = await load();
  assert.deepEqual(await a.createPostAction({ title: '  ', body: 'x', imageUrls: [] }), { kind: 'failed' });
  assert.equal(harness.calls.length, 0);
});

test('글 등록: PLAIN 은 빈 본문이면 투표가 있어도 failed', async () => {
  const a = await load();
  const poll = { question: 'q', options: ['a', 'b'] } as never;
  assert.deepEqual(await a.createPostAction({ title: 't', body: '  ', imageUrls: [], poll }), { kind: 'failed' });
  assert.equal(harness.calls.length, 0);
});

test('글 등록: BLOCKS 는 [] 이고 투표가 없을 때만 failed, 투표가 있으면 통과', async () => {
  const a = await load();
  harness.impl.createPost = () => okOf(1);
  assert.deepEqual(await a.createPostAction({ title: 't', body: '[]', bodyFormat: 'BLOCKS', imageUrls: [] }), { kind: 'failed' });
  assert.deepEqual(await a.createPostAction({ title: 't', body: ' [] ', bodyFormat: 'BLOCKS', imageUrls: [], poll: null }), { kind: 'failed' });
  assert.equal(harness.calls.length, 0);
  const poll = { question: 'q', options: ['a', 'b'] } as never;
  assert.equal((await a.createPostAction({ title: 't', body: '[]', bodyFormat: 'BLOCKS', imageUrls: [], poll })).kind, 'ok');
  assert.equal((await a.createPostAction({ title: 't', body: '[{"a":1}]', bodyFormat: 'BLOCKS', imageUrls: [] })).kind, 'ok');
  assert.equal(harness.calls.length, 2);
});

test('글 등록: 비로그인·401·실패', async () => {
  const a = await load();
  const input = { title: 't', body: 'b', imageUrls: [] };
  harness.impl.createPost = () => failOf('unauthorized', 401);
  assert.deepEqual(await a.createPostAction(input), { kind: 'unauthorized' });
  harness.impl.createPost = () => failOf('parse');
  assert.deepEqual(await a.createPostAction(input), { kind: 'failed' });
  harness.calls.length = 0;
  resetHarness(null);
  assert.deepEqual(await a.createPostAction(input), { kind: 'unauthorized' });
  assert.equal(harness.calls.length, 0);
});

test('링크 프리뷰: 성공 값, 실패·비로그인이면 url 만 든 값', async () => {
  const a = await load();
  const bare = { url: 'https://x', title: null, description: null, imageUrl: null, siteName: null };
  const full = { url: 'https://x', title: 'T', description: 'D', imageUrl: 'I', siteName: 'S' };
  harness.impl.fetchLinkPreview = () => okOf(full);
  assert.deepEqual(await a.fetchLinkPreviewAction('https://x'), full);
  assert.deepEqual(harness.calls, [{ name: 'fetchLinkPreview', args: ['https://x', T] }]);
  harness.impl.fetchLinkPreview = () => failOf('server', 500);
  assert.deepEqual(await a.fetchLinkPreviewAction('https://x'), bare);
  harness.calls.length = 0;
  resetHarness(null);
  assert.deepEqual(await a.fetchLinkPreviewAction('https://x'), bare);
  assert.equal(harness.calls.length, 0);
});

test('글 수정: 다듬어 보내고 성공하면 상세를 다시 그린다', async () => {
  const a = await load();
  harness.impl.updatePost = () => okOf(null);
  const r = await a.updatePostAction(8, { boardTeamId: 3, title: ' t ', body: ' b ', imageUrls: ['i'] });
  assert.deepEqual(r, { kind: 'ok', value: true });
  assert.deepEqual(harness.calls, [
    { name: 'updatePost', args: [8, { boardTeamId: 3, title: 't', body: 'b', bodyFormat: 'PLAIN', imageUrls: ['i'] }, T] },
  ]);
  assert.deepEqual(harness.revalidated, ['/community/post/8']);
});

test('글 수정: boardTeamId null 을 그대로 보낸다', async () => {
  const a = await load();
  harness.impl.updatePost = () => okOf(null);
  await a.updatePostAction(8, { boardTeamId: null, title: 't', body: 'b', imageUrls: [] });
  assert.equal((harness.calls[0]?.args[1] as { boardTeamId: unknown }).boardTeamId, null);
});

test('글 수정: 빈 제목·빈 본문·BLOCKS 의 [] 는 failed', async () => {
  const a = await load();
  const base = { boardTeamId: null, imageUrls: [] };
  assert.deepEqual(await a.updatePostAction(8, { ...base, title: ' ', body: 'b' }), { kind: 'failed' });
  assert.deepEqual(await a.updatePostAction(8, { ...base, title: 't', body: ' ' }), { kind: 'failed' });
  assert.deepEqual(await a.updatePostAction(8, { ...base, title: 't', body: '[]', bodyFormat: 'BLOCKS' }), { kind: 'failed' });
  assert.equal(harness.calls.length, 0);
});

test('글 수정: 실패하면 revalidate 하지 않는다', async () => {
  const a = await load();
  const input = { boardTeamId: null, title: 't', body: 'b', imageUrls: [] };
  harness.impl.updatePost = () => failOf('unauthorized', 401);
  assert.deepEqual(await a.updatePostAction(8, input), { kind: 'unauthorized' });
  harness.impl.updatePost = () => failOf('server', 500);
  assert.deepEqual(await a.updatePostAction(8, input), { kind: 'failed' });
  assert.deepEqual(harness.revalidated, []);
  resetHarness(null);
  assert.deepEqual(await a.updatePostAction(8, input), { kind: 'unauthorized' });
});
