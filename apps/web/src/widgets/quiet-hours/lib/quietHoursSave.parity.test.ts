import assert from 'node:assert/strict';
import test from 'node:test';

import type { QuietHours } from 'warding-api';

import { attemptQuietSave, guardQuietSave, settleQuietSave } from './quietHoursSave';

const server: QuietHours = { enabled: true, start: '23:00', end: '07:00' };

test('저장 중에는 추가 요청을 무시한다(연타 방지)', () => {
  assert.equal(guardQuietSave(true, { ...server, enabled: false }), 'skip');
});

test('켜진 상태에서 시작 == 종료면 왕복 없이 막는다', () => {
  assert.equal(guardQuietSave(false, { ...server, end: server.start }), 'sameTime');
});

test('꺼진 상태에서는 시작 == 종료여도 저장한다', () => {
  assert.equal(guardQuietSave(false, { ...server, enabled: false, end: server.start }), 'go');
});

test('다른 시각이면 저장한다', () => {
  assert.equal(guardQuietSave(false, { ...server, start: '22:00' }), 'go');
});

test('저장이 성공하면 서버가 돌려준 값을 쓴다', () => {
  const returned: QuietHours = { enabled: false, start: '23:00', end: '07:00' };
  assert.deepEqual(settleQuietSave(server, { kind: 'ok', value: returned }), {
    settings: returned,
    login: false,
    failed: false,
  });
});

test('저장이 실패하면 이전 값으로 되돌리고 오류를 세운다', () => {
  assert.deepEqual(settleQuietSave(server, { kind: 'failed' }), { settings: server, login: false, failed: true });
});

test('인증 실패면 되돌리고 로그인으로 보내며 오류 문구는 세우지 않는다', () => {
  assert.deepEqual(settleQuietSave(server, { kind: 'unauthorized' }), { settings: server, login: true, failed: false });
});

test('저장 요청이 예외로 끝나도 실패로 돌려주고 되돌릴 수 있다', async () => {
  const r = await attemptQuietSave(async () => {
    throw new Error('network');
  }, { ...server, enabled: false });
  assert.deepEqual(r, { kind: 'failed' });
  assert.deepEqual(settleQuietSave(server, r), { settings: server, login: false, failed: true });
});

test('저장 요청이 정상 응답이면 그대로 돌려준다', async () => {
  const returned: QuietHours = { ...server, enabled: false };
  const r = await attemptQuietSave(async (n) => ({ kind: 'ok', value: n }), returned);
  assert.deepEqual(r, { kind: 'ok', value: returned });
});

test('이전 값이 없어도(null) 실패하면 null 로 되돌리고 오류를 세운다', () => {
  assert.deepEqual(settleQuietSave(null, { kind: 'failed' }), { settings: null, login: false, failed: true });
});
