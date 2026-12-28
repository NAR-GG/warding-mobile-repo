import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { MAX_PAST_DAYS, dateLimits, formatDateKo, toDateInput } from './date';

describe('support date', () => {
  it('기기의 현지 날짜를 YYYY-MM-DD 로 만든다(UTC 로 밀리지 않는다)', () => {
    // 현지 자정 직후여도 날짜가 하루 전으로 가면 안 된다
    assert.equal(toDateInput(new Date(2026, 11, 29, 0, 5)), '2026-12-29');
    assert.equal(toDateInput(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  });

  it('고를 수 있는 범위는 오늘부터 30일 전까지다(달·해가 바뀌어도)', () => {
    assert.deepEqual(dateLimits(new Date(2026, 0, 10, 12)), { min: '2025-12-11', max: '2026-01-10' });
    assert.equal(MAX_PAST_DAYS, 30);
  });

  it('채팅에는 "12월 28일" 로 보인다', () => {
    assert.equal(formatDateKo('2026-12-28'), '12월 28일');
    assert.equal(formatDateKo('2026-01-05'), '1월 5일');
  });
});
