import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness(['fetchProfileImageSignature', 'updateMyProfile']);

const load = () => import('./actions');
const T = { token: 'tok' };
const input = { name: '홍길동', tag: 'ab12', favoriteTeamId: 5, profileImageUrl: null as string | null };

beforeEach(() => resetHarness());

test('사진 서명: 성공·401·실패·비로그인', async () => {
  const a = await load();
  harness.impl.fetchProfileImageSignature = () => okOf({ s: 1 });
  assert.deepEqual(await a.signProfileImageAction(), { kind: 'ok', value: { s: 1 } });
  assert.deepEqual(harness.calls, [{ name: 'fetchProfileImageSignature', args: [T] }]);
  harness.impl.fetchProfileImageSignature = () => failOf('unauthorized', 401);
  assert.deepEqual(await a.signProfileImageAction(), { kind: 'unauthorized' });
  harness.impl.fetchProfileImageSignature = () => failOf('server', 500);
  assert.deepEqual(await a.signProfileImageAction(), { kind: 'failed' });
  harness.calls.length = 0;
  resetHarness(null);
  assert.deepEqual(await a.signProfileImageAction(), { kind: 'unauthorized' });
  assert.equal(harness.calls.length, 0);
});

test('저장: 이름·태그를 다듬어 PUT 한다', async () => {
  const a = await load();
  harness.impl.updateMyProfile = () => okOf(null);
  assert.deepEqual(await a.saveProfileAction({ ...input, name: ' 홍 ', tag: ' ab12 ', profileImageUrl: 'u' }), { kind: 'ok', value: null });
  assert.deepEqual(harness.calls, [
    { name: 'updateMyProfile', args: [{ name: '홍', tag: 'ab12', favoriteTeamId: 5, profileImageUrl: 'u' }, T] },
  ]);
});

test('저장: 빈 이름은 failed', async () => {
  const a = await load();
  assert.deepEqual(await a.saveProfileAction({ ...input, name: '   ' }), { kind: 'failed' });
  assert.equal(harness.calls.length, 0);
});

test('저장: 태그는 영숫자 2~5자만 통과한다', async () => {
  const a = await load();
  harness.impl.updateMyProfile = () => okOf(null);
  for (const tag of ['a', '', 'abcdef', 'ab_1', 'a b', '한글', 'ab-1']) {
    assert.deepEqual(await a.saveProfileAction({ ...input, tag }), { kind: 'failed' }, tag);
  }
  assert.equal(harness.calls.length, 0);
  for (const tag of ['ab', 'ABCDE', '12345', 'aB3']) {
    assert.equal((await a.saveProfileAction({ ...input, tag })).kind, 'ok', tag);
  }
});

test('저장: 비로그인이면 unauthorized', async () => {
  const a = await load();
  resetHarness(null);
  assert.deepEqual(await a.saveProfileAction(input), { kind: 'unauthorized' });
  assert.equal(harness.calls.length, 0);
});

test('저장: 409 는 닉네임 중복(conflict)이다', async () => {
  const a = await load();
  harness.impl.updateMyProfile = () => failOf('server', 409);
  assert.deepEqual(await a.saveProfileAction(input), { kind: 'conflict' });
});

test('저장: 그 외 실패는 failed, 401 은 unauthorized', async () => {
  const a = await load();
  harness.impl.updateMyProfile = () => failOf('server', 500);
  assert.deepEqual(await a.saveProfileAction(input), { kind: 'failed' });
  harness.impl.updateMyProfile = () => failOf('network');
  assert.deepEqual(await a.saveProfileAction(input), { kind: 'failed' });
  harness.impl.updateMyProfile = () => failOf('unauthorized', 401);
  assert.deepEqual(await a.saveProfileAction(input), { kind: 'unauthorized' });
  harness.impl.updateMyProfile = () => failOf('network', 409);
  assert.deepEqual(await a.saveProfileAction(input), { kind: 'failed' });
});
