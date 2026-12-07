import assert from 'node:assert/strict';
import test from 'node:test';

import { selectTeam } from './teamSelect';

const ORIGINAL = 1;

test('쿨다운이 없으면 다른 팀을 고를 수 있다', () => {
  const r = selectTeam({ id: 2, currentId: ORIGINAL, originalId: ORIGINAL, locked: false });
  assert.deepEqual(r, { kind: 'changed', teamId: 2 });
});

test('쿨다운 중이면 다른 팀 선택이 거절된다', () => {
  const r = selectTeam({ id: 2, currentId: ORIGINAL, originalId: ORIGINAL, locked: true });
  assert.deepEqual(r, { kind: 'locked' });
});

test('쿨다운 중이어도 원래 팀 재선택은 통과한다', () => {
  const r = selectTeam({ id: ORIGINAL, currentId: 2, originalId: ORIGINAL, locked: true });
  assert.deepEqual(r, { kind: 'changed', teamId: ORIGINAL });
});

test('이미 고른 팀을 다시 고르면 아무것도 바꾸지 않는다', () => {
  assert.deepEqual(selectTeam({ id: 2, currentId: 2, originalId: ORIGINAL, locked: true }), { kind: 'same' });
  assert.deepEqual(selectTeam({ id: 2, currentId: 2, originalId: ORIGINAL, locked: false }), { kind: 'same' });
});

test('원래 팀이 없으면 쿨다운 중 어떤 팀도 거절된다', () => {
  const r = selectTeam({ id: 3, currentId: null, originalId: null, locked: true });
  assert.deepEqual(r, { kind: 'locked' });
});
