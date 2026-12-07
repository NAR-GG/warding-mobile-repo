import test from 'node:test';
import assert from 'node:assert/strict';

import { isMyActivityTab, MY_ACTIVITY_TABS } from './tabs';

test('탭은 글·댓글·스크랩 세 개고 순서가 고정이다', () => {
  assert.deepEqual([...MY_ACTIVITY_TABS], ['posts', 'comments', 'scraps']);
});

test('정의된 탭 값은 모두 true', () => {
  for (const t of MY_ACTIVITY_TABS) assert.equal(isMyActivityTab(t), true, t);
});

test('모르는 값·빈 문자열·대소문자 다른 값은 false', () => {
  for (const v of ['', 'post', 'Posts', 'POSTS', ' posts', 'posts ', 'likes', 'constructor', 'length', '0']) {
    assert.equal(isMyActivityTab(v), false, JSON.stringify(v));
  }
});
