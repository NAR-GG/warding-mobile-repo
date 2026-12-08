import assert from 'node:assert/strict';
import test from 'node:test';

import type { Failure } from 'warding-api';

import { toCheerWrite } from './writeResult';

const fail = (failure: Failure) => ({ ok: false, failure }) as const;

test('성공은 값을 옮긴다', () => {
  assert.deepEqual(toCheerWrite({ ok: true, value: 5 }, (n) => n * 2), { kind: 'ok', value: 10 });
});

test('403 + 편집 차단 코드는 blocked(만료가 아니다)', () => {
  assert.deepEqual(toCheerWrite(fail({ kind: 'unauthorized', cause: '{"code":"PLAYER_FAN_EDIT_BLOCKED"}' }), () => 0), { kind: 'blocked' });
});

test('401·코드 없는 403 은 unauthorized', () => {
  assert.deepEqual(toCheerWrite(fail({ kind: 'unauthorized', cause: 'expired' }), () => 0), { kind: 'unauthorized' });
  assert.deepEqual(toCheerWrite(fail({ kind: 'unauthorized' }), () => 0), { kind: 'unauthorized' });
});

test('429 는 rateLimited, 다른 서버 오류·네트워크·파싱은 failed', () => {
  assert.deepEqual(toCheerWrite(fail({ kind: 'server', statusCode: 429 }), () => 0), { kind: 'rateLimited' });
  assert.deepEqual(toCheerWrite(fail({ kind: 'server', statusCode: 500 }), () => 0), { kind: 'failed' });
  assert.deepEqual(toCheerWrite(fail({ kind: 'network' }), () => 0), { kind: 'failed' });
  assert.deepEqual(toCheerWrite(fail({ kind: 'parse' }), () => 0), { kind: 'failed' });
});
