import test from 'node:test';
import assert from 'node:assert/strict';

import { DEFAULT_MATCH_ALARM, canConfirmMatchAlarm } from './draft';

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
