import assert from 'node:assert/strict';
import test from 'node:test';

import { mockWeeklyCheerSource, weeklyCheerSource } from './weeklyCheer';

test('선수 id 로 정해지는 알려진 값', async () => {
  assert.equal(await weeklyCheerSource.weeklyCheer(0), 1200);
  assert.equal(await weeklyCheerSource.weeklyCheer(1), 9119);
  assert.equal(await weeklyCheerSource.weeklyCheer(2), 7238);
  assert.equal(await weeklyCheerSource.weeklyCheer(7), 7633);
  assert.equal(await weeklyCheerSource.weeklyCheer(100), 9100);
  assert.equal(await weeklyCheerSource.weeklyCheer(12345), 6255);
});

test('9800 주기로 되돌아온다', async () => {
  assert.equal(await weeklyCheerSource.weeklyCheer(9800), 1200);
  assert.equal(await weeklyCheerSource.weeklyCheer(9801), await weeklyCheerSource.weeklyCheer(1));
});

test('항상 1200 이상 10999 이하', async () => {
  for (let id = 0; id < 2000; id += 1) {
    const n = await weeklyCheerSource.weeklyCheer(id);
    assert.ok(n >= 1200 && n <= 10999, `${id} -> ${n}`);
  }
});

test('같은 id 는 여러 번 불러도 같다', async () => {
  assert.equal(await weeklyCheerSource.weeklyCheer(42), await weeklyCheerSource.weeklyCheer(42));
});

test('공개 소스는 목 구현이다', () => {
  assert.equal(weeklyCheerSource, mockWeeklyCheerSource);
});
