import { registerHooks } from 'node:module';
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness(['fetchMyPosts', 'fetchMyComments', 'fetchScraps']);

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '../ui/normalizeActivity') {
      const source = 'export const normalizeActivity = (page) => ({ items: [], nextCursor: page.nextCursor });';
      return { url: 'data:text/javascript,' + encodeURIComponent(source), shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const load = () => import('./loadMoreActivity');

beforeEach(() => resetHarness());

test('탭마다 맞는 조회를 부르고 커서와 토큰을 넘긴다', async () => {
  const { loadMoreActivity } = await load();
  harness.impl.fetchMyPosts = () => okOf({ posts: [], nextCursor: null });
  harness.impl.fetchMyComments = () => okOf({ comments: [], nextCursor: null });
  harness.impl.fetchScraps = () => okOf({ items: [], nextCursor: null });

  await loadMoreActivity('posts', 1);
  await loadMoreActivity('comments', 2);
  await loadMoreActivity('scraps', 3);

  const opts = { token: 'tok', cache: 'no-store' };
  assert.deepEqual(harness.calls, [
    { name: 'fetchMyPosts', args: [{ cursor: 1 }, opts] },
    { name: 'fetchMyComments', args: [{ cursor: 2 }, opts] },
    { name: 'fetchScraps', args: [{ cursor: 3 }, opts] },
  ]);
});

test('성공하면 다음 커서를 돌려주고, 마지막 쪽이면 null 이다', async () => {
  const { loadMoreActivity } = await load();
  harness.impl.fetchMyPosts = () => okOf({ posts: [], nextCursor: 5 });
  assert.equal((await loadMoreActivity('posts', 1))!.nextCursor, 5);

  harness.impl.fetchMyPosts = () => okOf({ posts: [], nextCursor: null });
  assert.equal((await loadMoreActivity('posts', 5))!.nextCursor, null);
});

test('실패하면 null 이다 — 이미 보던 목록을 에러로 덮지 않는다', async () => {
  const { loadMoreActivity } = await load();
  harness.impl.fetchMyComments = () => failOf('server', 500);
  assert.equal(await loadMoreActivity('comments', 1), null);
});

test('비로그인이면 서버를 부르지 않고 null', async () => {
  const { loadMoreActivity } = await load();
  resetHarness(null);
  assert.equal(await loadMoreActivity('scraps', 1), null);
  assert.equal(harness.calls.length, 0);
});
