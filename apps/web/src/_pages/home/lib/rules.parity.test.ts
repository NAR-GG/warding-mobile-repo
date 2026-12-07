import test from 'node:test';
import assert from 'node:assert/strict';

import { liveElapsedSeconds } from './rules';

test('Dart live_elapsed_test — 홈의 경과 초(startedAt, 스냅샷, 지금)', () => {
  const now = new Date('2026-12-07T12:00:00Z');
  const ago = (s: number) => new Date(now.getTime() - s * 1000);
  assert.equal(liveElapsedSeconds(null, 725, now), 725);
  assert.equal(liveElapsedSeconds(ago(1200), 600, now), 1200);
  assert.equal(liveElapsedSeconds(now, 725, now), 725);
  assert.equal(liveElapsedSeconds(ago(600), 600, now), 600);
  assert.equal(liveElapsedSeconds(ago(601), 600, now), 601);
});
