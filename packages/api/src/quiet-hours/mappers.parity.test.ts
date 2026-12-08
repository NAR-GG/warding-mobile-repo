import test from 'node:test';
import assert from 'node:assert/strict';

import { toQuietHours } from './mappers';
import { QUIET_HOURS_INITIAL, isSameTime } from './types';

test('Dart quiet_hours_test — "HH:mm" 을 파싱한다', () => {
  assert.deepEqual(toQuietHours({ enabled: true, startTime: '23:30', endTime: '08:00' }), {
    enabled: true,
    start: '23:30',
    end: '08:00',
  });
});

test('Dart quiet_hours_test — 시각이 없거나 형식이 깨지면 기본값으로 떨어진다', () => {
  const missing = toQuietHours({ enabled: false });
  assert.equal(missing.start, QUIET_HOURS_INITIAL.start);
  assert.equal(missing.end, QUIET_HOURS_INITIAL.end);

  const broken = toQuietHours({ startTime: '1시', endTime: '25:00' });
  assert.equal(broken.start, QUIET_HOURS_INITIAL.start);
  assert.equal(broken.end, QUIET_HOURS_INITIAL.end);
});

test('Dart quiet_hours_test — isSameTime: 시작 == 종료면 true, 5분 차이면 false', () => {
  assert.equal(isSameTime({ enabled: true, start: '01:00', end: '01:00' }), true);
  assert.equal(isSameTime({ enabled: true, start: '01:00', end: '01:05' }), false);
});

test('Dart quiet_hours_test — 자정을 넘는 구간도 그대로 읽는다', () => {
  const q = toQuietHours({ enabled: true, startTime: '23:00', endTime: '08:00' });
  assert.equal(q.start, '23:00');
  assert.equal(q.end, '08:00');
});

test('Dart quiet_hours_test — initial: 01:00~08:00, 꺼짐', () => {
  assert.deepEqual(QUIET_HOURS_INITIAL, { enabled: false, start: '01:00', end: '08:00' });
});
