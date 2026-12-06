import assert from 'node:assert/strict';
import test from 'node:test';

import { DEFAULT_PLAYER_TAB, PLAYER_TABS, parseTab } from './tabs';

test('parseTab: 모든 탭 허용, 배열은 첫 값, 없거나 모르는 값·빈 문자열은 기본 탭', () => {
  for (const tab of PLAYER_TABS) assert.equal(parseTab(tab), tab);
  assert.equal(parseTab(['record', 'wiki']), 'record');
  assert.equal(parseTab([]), DEFAULT_PLAYER_TAB);
  assert.equal(parseTab(undefined), DEFAULT_PLAYER_TAB);
  assert.equal(parseTab(''), DEFAULT_PLAYER_TAB);
  assert.equal(parseTab('nope'), DEFAULT_PLAYER_TAB);
  assert.equal(parseTab('Feed'), DEFAULT_PLAYER_TAB);
});
