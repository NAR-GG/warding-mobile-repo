import assert from 'node:assert/strict';
import test from 'node:test';

import { MESSAGE_MAX, clampMessage, messageLength, validateMessage, withReported } from './rules';

test('clampMessage: 정확히 40자는 그대로, 41자부터 자른다(이모지는 코드포인트 1글자)', () => {
  const s40 = 'a'.repeat(MESSAGE_MAX);
  assert.equal(clampMessage(s40), s40);
  assert.equal(clampMessage(s40 + 'b'), s40);
  const emoji40 = '😀'.repeat(MESSAGE_MAX);
  assert.equal(clampMessage(emoji40), emoji40);
  assert.equal(clampMessage(emoji40 + '😀'), emoji40);
  assert.equal(messageLength('😀a'), 2);
});

test('validateMessage: 개행 뭉치(여러 줄·앞뒤 공백)는 공백 하나로, 40자 경계', () => {
  assert.deepEqual(validateMessage('  가\n\n  나  \n다 '), { ok: true, text: '가 나 다' });
  assert.deepEqual(validateMessage('가 \n 나'), { ok: true, text: '가 나' });
  assert.deepEqual(validateMessage('a'.repeat(40)), { ok: true, text: 'a'.repeat(40) });
  assert.deepEqual(validateMessage('a'.repeat(41)), { ok: false });
  assert.deepEqual(validateMessage(' \n '), { ok: false });
  assert.deepEqual(validateMessage(''), { ok: false });
});

test('withReported: 원본을 바꾸지 않고 새 집합을 돌려준다', () => {
  const s = new Set(['a']);
  const n = withReported(s, 'b');
  assert.deepEqual([...n].sort(), ['a', 'b']);
  assert.equal(s.size, 1);
});
