import assert from 'node:assert/strict';
import test from 'node:test';

import { parseDismissed } from './rules';

test('Dart notice_preference_repository_test — 저장된 목록은 id 집합으로 읽힌다', () => {
  assert.deepEqual(parseDismissed('[7]'), new Set([7]));
  assert.deepEqual(parseDismissed('[1,2]'), new Set([1, 2]));
  assert.deepEqual(parseDismissed('[1,2,3]'), new Set([1, 2, 3]));
});

test('Dart notice_preference_repository_test — 저장된 적 없으면 빈 셋', () => {
  assert.deepEqual(parseDismissed(null), new Set());
});

test('Dart notice_preference_repository_test — 손상된 값이면 빈 셋', () => {
  assert.deepEqual(parseDismissed('not-json'), new Set());
});

test('parseDismissed 가 돌려준 집합을 고쳐도 저장 문자열은 그대로다', () => {
  const raw = '[1]';
  const parsed = parseDismissed(raw);
  parsed.add(999);
  assert.deepEqual(parseDismissed(raw), new Set([1]));
});
