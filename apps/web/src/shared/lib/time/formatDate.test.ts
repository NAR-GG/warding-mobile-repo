import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatDate } from './formatDate';

describe('formatDate', () => {
  it('월·일을 두 자리로 채운다', () => {
    assert.equal(formatDate(new Date('2026-03-04T03:00:00Z'), 0), '2026.03.04');
    assert.equal(formatDate(new Date('2026-01-09T12:00:00Z'), 0), '2026.01.09');
  });

  it('두 자리 월·일은 그대로', () => {
    assert.equal(formatDate(new Date('2026-12-31T12:00:00Z'), 0), '2026.12.31');
    assert.equal(formatDate(new Date('2026-10-10T12:00:00Z'), 0), '2026.10.10');
  });

  it('기본 오프셋은 KST(+540) 다', () => {
    assert.equal(formatDate(new Date('2026-05-05T15:00:00Z')), '2026.05.06');
    assert.equal(formatDate(new Date('2026-05-05T14:59:59Z')), '2026.05.05');
  });

  it('음수 오프셋은 전날로 간다', () => {
    assert.equal(formatDate(new Date('2026-05-05T07:59:59Z'), -480), '2026.05.04');
    assert.equal(formatDate(new Date('2026-05-05T08:00:00Z'), -480), '2026.05.05');
  });

  it('연말·연초 경계에서 연도가 바뀐다', () => {
    assert.equal(formatDate(new Date('2026-12-31T23:59:59Z'), 0), '2026.12.31');
    assert.equal(formatDate(new Date('2026-12-31T23:59:59Z'), 1), '2027.01.01');
  });

  it('유효하지 않은 오프셋은 KST 로 계산한다', () => {
    const t = new Date('2026-05-05T15:00:00Z');
    assert.equal(formatDate(t, 99999), '2026.05.06');
    assert.equal(formatDate(t, 7), '2026.05.06');
    assert.equal(formatDate(t, Number.NaN), '2026.05.06');
  });
});
