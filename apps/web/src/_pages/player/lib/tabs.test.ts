import test from 'node:test';
import assert from 'node:assert/strict';

import { DEFAULT_PLAYER_TAB, parseTab } from './tabs';

test('알려진 탭은 그대로', () => {
  assert.equal(parseTab('wiki'), 'wiki');
  assert.equal(parseTab('record'), 'record');
});

test('없거나 모르는 값은 기본 탭', () => {
  assert.equal(parseTab(undefined), DEFAULT_PLAYER_TAB);
  assert.equal(parseTab(''), DEFAULT_PLAYER_TAB);
  assert.equal(parseTab('admin'), DEFAULT_PLAYER_TAB);
});

test('배열이면 첫 값', () => {
  assert.equal(parseTab(['cheer', 'wiki']), 'cheer');
  assert.equal(parseTab([]), DEFAULT_PLAYER_TAB);
});
