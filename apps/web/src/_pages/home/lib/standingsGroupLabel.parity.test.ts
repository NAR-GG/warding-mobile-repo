import test from 'node:test';
import assert from 'node:assert/strict';

import { groupKey } from './rules';

test('Dart standings_group_label_test — 아는 LCK 코드는 그룹 키로 바꾸고 대소문자를 같게 본다', () => {
  assert.equal(groupKey('LEGEND'), 'legendGroup');
  assert.equal(groupKey('RISE'), 'riseGroup');
  assert.equal(groupKey('legend'), 'legendGroup');
});

test('Dart standings_group_label_test — 읽을 수 있는 문구·처음 보는 코드는 키가 없어 서버 값이 그대로 쓰인다', () => {
  for (const name of ['결승', '4강', '그룹 스테이지', '플레이-인', 'CHALLENGE']) assert.equal(groupKey(name), null, name);
});
