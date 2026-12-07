import assert from 'node:assert/strict';
import test from 'node:test';

import { canWrite, canWriteToBoard, writeCooldownSeconds } from './writePermission';

test('회원은 전체 게시판에 쓸 수 있다', () => {
  assert.equal(canWriteToBoard({ loggedIn: true, myTeamId: 39, boardTeamId: null }), true);
});

test('회원은 자기 응원팀 게시판에 쓸 수 있다', () => {
  assert.equal(canWriteToBoard({ loggedIn: true, myTeamId: 39, boardTeamId: 39 }), true);
});

test('회원도 다른 팀 게시판에는 못 쓴다', () => {
  assert.equal(canWriteToBoard({ loggedIn: true, myTeamId: 39, boardTeamId: 23 }), false);
});

test('응원팀 미설정 회원은 전체만 쓰고 팀 게시판은 못 쓴다', () => {
  assert.equal(canWriteToBoard({ loggedIn: true, myTeamId: null, boardTeamId: null }), true);
  assert.equal(canWriteToBoard({ loggedIn: true, myTeamId: null, boardTeamId: 39 }), false);
});

test('비회원은 전체 게시판도 못 쓴다', () => {
  assert.equal(canWriteToBoard({ loggedIn: false, myTeamId: 39, boardTeamId: null }), false);
  assert.equal(canWriteToBoard({ loggedIn: false, myTeamId: 39, boardTeamId: 39 }), false);
});

test('서버가 못 쓴다고 하면 로컬 규칙보다 그쪽을 따른다', () => {
  const viewer = { canWrite: false, nextWritableAt: null };
  assert.equal(canWriteToBoard({ loggedIn: true, myTeamId: 39, boardTeamId: 39 }), true);
  assert.equal(canWrite({ viewer, loggedIn: true, myTeamId: 39, boardTeamId: 39 }), false);
});

test('서버 판정이 없으면 로컬 규칙으로 폴백한다', () => {
  assert.equal(canWrite({ viewer: null, loggedIn: false, myTeamId: null, boardTeamId: null }), false);
  assert.equal(canWrite({ viewer: null, loggedIn: true, myTeamId: null, boardTeamId: null }), true);
});

test('서버가 쓸 수 있다고 하면 비회원 로컬 규칙보다 서버를 따른다', () => {
  const viewer = { canWrite: true, nextWritableAt: null };
  assert.equal(canWrite({ viewer, loggedIn: false, myTeamId: null, boardTeamId: null }), true);
});

test('작성 간격은 게시판마다 따로 남고 간격은 자격과 별개다', () => {
  const now = Date.now();
  const until = new Date(now + 30_000);
  const all = { canWrite: true, nextWritableAt: until };
  const mine = { canWrite: true, nextWritableAt: null };
  assert.ok(writeCooldownSeconds(all.nextWritableAt, now) > 0);
  assert.equal(writeCooldownSeconds(mine.nextWritableAt, now), 0);
  assert.equal(canWrite({ viewer: all, loggedIn: true, myTeamId: 39, boardTeamId: null }), true);
});

test('남은 시간은 초 단위로 내림한 값에 1을 더하고, 지났으면 0', () => {
  const now = 1_000_000;
  assert.equal(writeCooldownSeconds(new Date(now + 30_000), now), 31);
  assert.equal(writeCooldownSeconds(new Date(now + 1_500), now), 2);
  assert.equal(writeCooldownSeconds(new Date(now + 500), now), 0);
  assert.equal(writeCooldownSeconds(new Date(now - 5_000), now), 0);
  assert.equal(writeCooldownSeconds(null, now), 0);
});
