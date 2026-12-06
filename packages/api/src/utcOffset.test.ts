// 기기 UTC 오프셋 검증 — 일정 API 쿼리와 웹 쿠키 해석이 같은 규칙을 쓴다.
import assert from 'node:assert/strict';
import test from 'node:test';

import { DEFAULT_UTC_OFFSET_MINUTES, MAX_UTC_OFFSET_MINUTES, MIN_UTC_OFFSET_MINUTES, normalizeUtcOffset } from './utcOffset';

test('상수: 기본 KST, 범위 UTC-12 ~ UTC+14', () => {
  assert.equal(DEFAULT_UTC_OFFSET_MINUTES, 540);
  assert.equal(MIN_UTC_OFFSET_MINUTES, -720);
  assert.equal(MAX_UTC_OFFSET_MINUTES, 840);
});

test('실제 시간대 값(KST·UTC·미국 서부·네팔·최소·최대)은 그대로', () => {
  for (const v of [540, 0, -480, -420, 345, 330, 765, 840, -720, 60, 15, -15]) assert.equal(normalizeUtcOffset(v), v, String(v));
});

test('범위 밖·소수·NaN·Infinity·숫자가 아닌 값은 KST', () => {
  for (const v of [841, 855, -721, -735, 900, -780, 10_005, 10_000, 541, -479, 1, 14, 16, -1, 839, -719, 540.5, NaN, Infinity, -Infinity, '540', null, undefined, {}, [], true]) {
    assert.equal(normalizeUtcOffset(v), 540, String(v));
  }
});

test('-0 은 0 으로 접는다(쿼리에 "-0" 이 나가지 않게)', () => {
  assert.equal(Object.is(normalizeUtcOffset(-0), 0), true);
  assert.equal(`${normalizeUtcOffset(-0)}`, '0');
});
