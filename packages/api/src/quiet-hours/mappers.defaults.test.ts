// 잠자기 매퍼 경계 테스트 — 시각 파싱의 경계.
import assert from 'node:assert/strict';
import test from 'node:test';

import { toQuietHours } from './mappers';

const t = (startTime: unknown, endTime: unknown = '08:00') => toQuietHours({ startTime, endTime });

test('시각 경계: 23:59·00:00 은 받고 24:00·23:60 은 초기값', () => {
  assert.equal(t('23:59').start, '23:59');
  assert.equal(t('00:00').start, '00:00');
  assert.equal(t('24:00').start, '01:00');
  assert.equal(t('23:60').start, '01:00');
  assert.equal(t('00:59').start, '00:59');
});

test('형식이 어긋나면 초기값: 한 자리·접두 문자·숫자 아님', () => {
  assert.equal(t('1:00').start, '01:00');
  assert.equal(t('x01:30').start, '01:00');
  assert.equal(t(' 02:30').start, '01:00');
  assert.equal(t(2300).start, '01:00');
  assert.equal(t(null).start, '01:00');
  assert.equal(t('').start, '01:00');
  assert.equal(t('0230').start, '01:00');
});

test('종료 시각도 같은 규칙, enabled 는 불리언만', () => {
  assert.equal(t('01:00', '25:00').end, '08:00');
  assert.equal(t('01:00', '22:15:30').end, '22:15');
  assert.equal(toQuietHours({ enabled: true }).enabled, true);
  assert.equal(toQuietHours({ enabled: 'true' }).enabled, false);
  assert.throws(() => toQuietHours(null), /quiet-hours/);
});
