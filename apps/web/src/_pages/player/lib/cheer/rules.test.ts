import assert from 'node:assert/strict';
import test from 'node:test';

import { CHEER_BATCH_MAX, MESSAGE_MAX, cheerBatches, clampMessage, messageLength, validateMessage, withReported } from './rules';

test('한마디: 앞뒤 공백을 걷는다', () => {
  assert.deepEqual(validateMessage('  가자  '), { ok: true, text: '가자' });
});

test('한마디: 빈 글·공백만은 안 된다', () => {
  assert.deepEqual(validateMessage(''), { ok: false });
  assert.deepEqual(validateMessage('  \n '), { ok: false });
});

test('한마디: 40자는 되고 41자는 안 된다', () => {
  assert.equal(validateMessage('가'.repeat(MESSAGE_MAX)).ok, true);
  assert.equal(validateMessage('가'.repeat(MESSAGE_MAX + 1)).ok, false);
});

test('한마디: 이모지는 한 글자로 센다', () => {
  assert.equal(messageLength('🔥'.repeat(40)), 40);
  assert.equal(validateMessage('🔥'.repeat(40)).ok, true);
});

test('한마디: 개행은 한 줄로 합친다', () => {
  assert.deepEqual(validateMessage('가\n나'), { ok: true, text: '가 나' });
});

test('withReported 는 원본을 바꾸지 않는다', () => {
  const a = new Set([1]);
  const b = withReported(a, 2);
  assert.deepEqual([...a], [1]);
  assert.deepEqual([...b], [1, 2]);
});

test('clampMessage: 코드포인트 40자에서 자르고 이모지를 쪼개지 않는다', () => {
  assert.equal(clampMessage('가'.repeat(50)), '가'.repeat(40));
  assert.equal(clampMessage('🔥'.repeat(50)), '🔥'.repeat(40));
  assert.equal(clampMessage('짧은 글'), '짧은 글');
});

test('cheerBatches: 30 개씩 나누고 나머지를 마지막에 둔다', () => {
  assert.equal(CHEER_BATCH_MAX, 30);
  assert.deepEqual(cheerBatches(1), [1]);
  assert.deepEqual(cheerBatches(30), [30]);
  assert.deepEqual(cheerBatches(31), [30, 1]);
  assert.deepEqual(cheerBatches(75), [30, 30, 15]);
});

test('cheerBatches: 0 이하·소수·NaN·Infinity 는 보낼 것이 없다, 소수는 내림', () => {
  assert.deepEqual(cheerBatches(0), []);
  assert.deepEqual(cheerBatches(-3), []);
  assert.deepEqual(cheerBatches(Number.NaN), []);
  assert.deepEqual(cheerBatches(Number.POSITIVE_INFINITY), []);
  assert.deepEqual(cheerBatches(0.9), []);
  assert.deepEqual(cheerBatches(2.7), [2]);
});
