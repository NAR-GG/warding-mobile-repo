// 뮤테이션 테스트에서 살아남은 분기(정규식 앵커·요일 라벨)를 고정한다.
import assert from 'node:assert/strict';
import test from 'node:test';

import { isValidDate, isValidMonth, weekdayLabels } from './calendar';

test('isValidDate: 앞뒤에 뭔가 붙거나 자릿수가 다르면 거부', () => {
  assert.equal(isValidDate('2026-12-07'), true);
  assert.equal(isValidDate('x2026-12-07'), false);
  assert.equal(isValidDate('2026-12-07x'), false);
  assert.equal(isValidDate('2026-12-070'), false);
  assert.equal(isValidDate('2026-2-07'), false);
  assert.equal(isValidDate('2026-02-30'), false);
  assert.equal(isValidDate('2028-02-29'), true);
  assert.equal(isValidDate('2026-02-29'), false);
  assert.equal(isValidDate(20261207), false);
  assert.equal(isValidDate(null), false);
});

test('isValidMonth: 01~12 만, 앵커·자릿수 엄격', () => {
  for (let m = 1; m <= 12; m++) assert.equal(isValidMonth(`2026-${String(m).padStart(2, '0')}`), true, String(m));
  for (const bad of ['2026-00', '2026-13', '2026-19', '2026-1', '202-12', 'x2026-12', '2026-12x', '2026-12-01', 'abcd-12', '']) {
    assert.equal(isValidMonth(bad), false, bad);
  }
  assert.equal(isValidMonth(202612), false);
  assert.equal(isValidMonth(undefined), false);
});

test('weekdayLabels: 시작 요일에 따라 정확한 순서', () => {
  assert.deepEqual(weekdayLabels('sunday'), ['일', '월', '화', '수', '목', '금', '토']);
  assert.deepEqual(weekdayLabels('monday'), ['월', '화', '수', '목', '금', '토', '일']);
});
