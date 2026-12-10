import assert from 'node:assert/strict';
import test from 'node:test';

import { neighborHrefs } from './neighbors';

test('neighborHrefs: 가운데 선수는 양쪽, 끝은 한쪽만, 줄에 없으면 없음', () => {
  assert.deepEqual(neighborHrefs([1, 2, 3], 2, true), { prev: '/my-player?id=1', next: '/my-player?id=3' });
  assert.deepEqual(neighborHrefs([1, 2, 3], 1, false), { prev: null, next: '/player/2' });
  assert.deepEqual(neighborHrefs([1, 2, 3], 3, false), { prev: '/player/2', next: null });
  assert.deepEqual(neighborHrefs([1, 2, 3], 9, true), { prev: null, next: null });
  assert.deepEqual(neighborHrefs([], 1, true), { prev: null, next: null });
});
