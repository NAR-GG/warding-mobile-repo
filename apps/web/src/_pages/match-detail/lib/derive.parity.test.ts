import test from 'node:test';
import assert from 'node:assert/strict';

import { formatGold } from './derive';

test('Dart gold_format_test — 1000 미만은 정수 그대로', () => {
  assert.equal(formatGold(0), '0');
  assert.equal(formatGold(999), '999');
});

test('Dart gold_format_test — 1000 이상은 소수점 한 자리 k', () => {
  assert.equal(formatGold(1000), '1.0k');
  assert.equal(formatGold(78600), '78.6k');
  assert.equal(formatGold(1049), '1.0k');
  assert.equal(formatGold(1050), '1.1k');
  assert.equal(formatGold(123456), '123.5k');
});
