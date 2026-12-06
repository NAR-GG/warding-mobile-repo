// 알림 절대 시각이 기기 오프셋을 따른다(Dart `formatNotificationAbsolute`).
import assert from 'node:assert/strict';
import test from 'node:test';

import { formatAbsolute } from './present';

const t = new Date('2026-12-31T16:06:00Z');

test('기본 KST, 오프셋 6종', () => {
  assert.equal(formatAbsolute(t), '2027-01-01 01:06');
  assert.equal(formatAbsolute(t, 540), '2027-01-01 01:06');
  assert.equal(formatAbsolute(t, 0), '2026-12-31 16:06');
  assert.equal(formatAbsolute(t, -480), '2026-12-31 08:06');
  assert.equal(formatAbsolute(t, 345), '2026-12-31 21:51');
  assert.equal(formatAbsolute(t, 840), '2027-01-01 06:06');
  assert.equal(formatAbsolute(t, -720), '2026-12-31 04:06');
});
