import test from 'node:test';
import assert from 'node:assert/strict';

import { toSoloRankSnapshot } from './mappers';
import { serverDate } from '../json';

const NOW = new Date('2026-09-25T21:30:00+09:00');

const finishedAt = (endedAt: string) =>
  toSoloRankSnapshot({ live: [], finished: [{ playerName: 'a', win: true, endedAt }] }, NOW).finished[0]!.minutesAgo;

test('Dart server_time_test — minutesSince: 지난 분을 내림으로 센다', () => {
  const ago = (sec: number) => new Date(NOW.getTime() - sec * 1000).toISOString();
  assert.equal(finishedAt(ago(300)), 5);
  assert.equal(finishedAt(ago(119)), 1);
  assert.equal(finishedAt(ago(59)), 0);
});

test('Dart server_time_test — minutesSince: null 이면 0, 미래면 0, 같은 시각이면 0', () => {
  const at = (sec: number) => new Date(NOW.getTime() + sec * 1000).toISOString();
  assert.equal(
    toSoloRankSnapshot({ live: [], finished: [{ playerName: 'a', win: true }] }, NOW).finished[0]!.minutesAgo,
    0,
  );
  assert.equal(finishedAt(at(600)), 0);
  assert.equal(finishedAt(at(0)), 0);
});

test('Dart server_time_test — parseServerTime: KST 보정과 오프셋', () => {
  const utc = (s: string) => serverDate(s)?.toISOString();
  assert.equal(utc('2026-09-16T22:19:16'), '2026-09-16T13:19:16.000Z');
  assert.equal(utc('2026-09-16T22:19:16+09:00'), '2026-09-16T13:19:16.000Z');
  assert.equal(utc('2026-09-16T22:19:16Z'), '2026-09-16T22:19:16.000Z');
  assert.equal(utc('2026-09-16T22:19:16-05:00'), '2026-09-17T03:19:16.000Z');
  assert.equal(serverDate(null), null);
  assert.equal(serverDate(123), null);
  assert.equal(serverDate(''), null);
  assert.equal(serverDate('not-a-date'), null);
});
