import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { RECOVER_WINDOW_MS, claimRecoverAttempt } from './recoverGate';

const memory = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
};

describe('claimRecoverAttempt', () => {
  it('첫 시도는 허용하고, 창 안의 재시도는 막는다', () => {
    const s = memory();
    assert.equal(claimRecoverAttempt(s, '/a', 1_000), true);
    assert.equal(claimRecoverAttempt(s, '/a', 1_000 + RECOVER_WINDOW_MS - 1), false);
  });

  it('창이 지나면 다시 허용한다', () => {
    const s = memory();
    claimRecoverAttempt(s, '/a', 1_000);
    assert.equal(claimRecoverAttempt(s, '/a', 1_000 + RECOVER_WINDOW_MS), true);
  });

  it('경로마다 따로 센다', () => {
    const s = memory();
    claimRecoverAttempt(s, '/a', 1_000);
    assert.equal(claimRecoverAttempt(s, '/b', 1_001), true);
  });

  it('저장소를 못 쓰면 시도하지 않는다', () => {
    assert.equal(claimRecoverAttempt(undefined, '/a'), false);
    const broken = {
      getItem: () => {
        throw new Error('x');
      },
      setItem: () => {},
    };
    assert.equal(claimRecoverAttempt(broken, '/a'), false);
  });
});
