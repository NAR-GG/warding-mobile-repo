// 잠자기 매퍼 회귀 테스트.
//
// **fixture 는 실측이 아니라 Dart 모델(`QuietHours.fromJson`)이 읽는 모양이다.**
// 엔드포인트는 인증 필수라 토큰 없이 받을 수 없었다 — 실응답 확인이 남아 있다.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

import { toQuietHours } from './mappers';
import { isSameTime } from './types';

const here = dirname(fileURLToPath(import.meta.url));
const fixture = JSON.parse(readFileSync(join(here, 'fixtures', 'quiet-hours.json'), 'utf8'));

test('응답을 옮긴다', () => {
  assert.deepEqual(toQuietHours(fixture), { enabled: true, start: '23:30', end: '07:00' });
});

test('초가 붙어 와도 HH:mm 으로 자른다', () => {
  assert.equal(toQuietHours({ enabled: true, startTime: '01:05:00', endTime: '08:00' }).start, '01:05');
});

test('빠지거나 어긋난 값은 초기값으로 떨어진다(Dart 와 같다)', () => {
  assert.deepEqual(toQuietHours({}), { enabled: false, start: '01:00', end: '08:00' });
  assert.equal(toQuietHours({ startTime: '25:00' }).start, '01:00');
});

test('객체가 아니면 던진다', () => {
  assert.throws(() => toQuietHours([]));
});

test('시작과 종료가 같은지 판정한다', () => {
  assert.equal(isSameTime({ enabled: true, start: '01:00', end: '01:00' }), true);
});
