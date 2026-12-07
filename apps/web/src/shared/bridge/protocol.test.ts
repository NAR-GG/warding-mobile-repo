import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { CHANNEL, EVENT_PREFIX } from './protocol';

describe('브리지 규약 상수', () => {
  it('채널 이름은 Dart 의 WardingBridge 와 같다', () => {
    assert.equal(CHANNEL, 'WardingBridge');
  });

  it('브로드캐스트 이벤트 접두사', () => {
    assert.equal(EVENT_PREFIX, 'warding:');
  });
});
