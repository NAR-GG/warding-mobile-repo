import assert from 'node:assert/strict';
import test from 'node:test';

import { kstDateKey, kstTime } from './rules';

const t = new Date('2026-12-31T16:45:00Z');

test('kstDateKey·kstTime: 기본 KST, 오프셋 6종', () => {
  const want: Record<number, [string, string]> = {
    540: ['2027-01-01', '01:45'],
    0: ['2026-12-31', '16:45'],
    [-480]: ['2026-12-31', '08:45'],
    345: ['2026-12-31', '22:30'],
    840: ['2027-01-01', '06:45'],
    [-720]: ['2026-12-31', '04:45'],
  };
  assert.deepEqual([kstDateKey(t), kstTime(t)], want[540]);
  for (const [o, w] of Object.entries(want)) assert.deepEqual([kstDateKey(t, Number(o)), kstTime(t, Number(o))], w, o);
});
