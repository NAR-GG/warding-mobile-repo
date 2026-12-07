import test from 'node:test';
import assert from 'node:assert/strict';

import {
  formatElapsed,
  liveSeconds,
  needsAlarmSync,
} from './live';

test('경과 시간: 시작 시각이 있으면 지금과의 차, 없으면 서버 값', () => {
  const now = new Date('2026-11-24T00:10:00Z');
  assert.equal(liveSeconds(new Date('2026-11-24T00:07:30Z'), 0, now), 150);
  assert.equal(liveSeconds(null, 42, now), 42);
  // 기기 시계가 서버보다 앞서면 음수가 아니라 0
  assert.equal(liveSeconds(new Date('2026-11-24T00:11:00Z'), 0, now), 0);
});

test('formatElapsed: m:ss, 한 시간 넘으면 h:mm:ss', () => {
  assert.equal(formatElapsed(0), '0:00');
  assert.equal(formatElapsed(65), '1:05');
  assert.equal(formatElapsed(3599), '59:59');
  assert.equal(formatElapsed(3600), '1:00:00');
  assert.equal(formatElapsed(3725), '1:02:05');
});


test('구독 직후 알림 PUT 은 서버 기본값(시작 켜짐·종료 꺼짐)과 다를 때만', () => {
  assert.equal(needsAlarmSync(true, false), false);
  assert.equal(needsAlarmSync(false, false), true);
  assert.equal(needsAlarmSync(true, true), true);
});
