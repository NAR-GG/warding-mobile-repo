import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_MATCH_ALARM,
  canConfirmMatchAlarm,
  formatElapsed,
  liveSeconds,
  mergeCheer,
  needsAlarmSync,
  nextCheerBatch,
} from './live';

test('응원은 한 번에 30개까지만 보낸다', () => {
  assert.equal(nextCheerBatch(0), 0);
  assert.equal(nextCheerBatch(7), 7);
  assert.equal(nextCheerBatch(30), 30);
  assert.equal(nextCheerBatch(31), 30);
  assert.equal(nextCheerBatch(-3), 0);
});

test('서버 합계는 로컬을 줄이지 못한다', () => {
  assert.deepEqual(mergeCheer({ total: 120, mine: 8 }, { total: 100, mine: 5 }), {
    total: 120,
    mine: 8,
  });
  assert.deepEqual(mergeCheer({ total: 10, mine: 1 }, { total: 100, mine: 5 }), {
    total: 100,
    mine: 5,
  });
});

test('경과 시간: 시작 시각이 있으면 지금과의 차, 없으면 서버 값', () => {
  const now = new Date('2026-11-24T00:10:00Z');
  assert.equal(liveSeconds(new Date('2026-11-24T00:07:30Z'), 0, now), 150);
  assert.equal(liveSeconds(null, 42, now), 42);
  // 기기 시계가 서버보다 앞서면 음수가 아니라 0
  assert.equal(liveSeconds(new Date('2026-11-24T00:11:00Z'), 0, now), 0);
});

test('formatElapsed: m:ss, 한 시간 넘으면 h:mm:ss', () => {
  assert.equal(formatElapsed(0), '0:00');
  assert.equal(formatElapsed(65), '1:05');
  assert.equal(formatElapsed(3599), '59:59');
  assert.equal(formatElapsed(3600), '1:00:00');
  assert.equal(formatElapsed(3725), '1:02:05');
});

test('경기 알림: 3종이 모두 꺼지면 확인할 수 없다', () => {
  assert.equal(canConfirmMatchAlarm(DEFAULT_MATCH_ALARM), true);
  assert.equal(
    canConfirmMatchAlarm({ ...DEFAULT_MATCH_ALARM, setStart: false, setEnd: false, liveEvent: false }),
    false,
  );
  // 라이브 이벤트 하나만 켜도 된다(세부 종류가 모두 꺼져 있어도 Dart 는 막지 않는다)
  assert.equal(
    canConfirmMatchAlarm({
      ...DEFAULT_MATCH_ALARM,
      setStart: false,
      setEnd: false,
      kill: false,
      baron: false,
    }),
    true,
  );
});

test('구독 직후 알림 PUT 은 서버 기본값(시작 켜짐·종료 꺼짐)과 다를 때만', () => {
  assert.equal(needsAlarmSync(true, false), false);
  assert.equal(needsAlarmSync(false, false), true);
  assert.equal(needsAlarmSync(true, true), true);
});
