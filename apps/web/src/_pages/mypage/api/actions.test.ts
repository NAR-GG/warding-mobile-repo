import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { failOf, harness, installServerHarness, okOf, resetHarness } from '@/shared/testing';

installServerHarness(['updateQuietHours']);

const load = () => import('./actions');
const hours = { enabled: true, start: '23:00', end: '07:00' };

beforeEach(() => resetHarness());

test('정상 입력이면 토큰과 no-store 로 저장하고 결과 값을 돌려준다', async () => {
  const { saveQuietHoursAction } = await load();
  harness.impl.updateQuietHours = () => okOf(hours);
  assert.deepEqual(await saveQuietHoursAction(hours), { kind: 'ok', value: hours });
  assert.deepEqual(harness.calls, [{ name: 'updateQuietHours', args: [hours, { token: 'tok', cache: 'no-store' }] }]);
});

test('비로그인이면 서버를 부르지 않고 unauthorized', async () => {
  const { saveQuietHoursAction } = await load();
  resetHarness(null);
  assert.deepEqual(await saveQuietHoursAction(hours), { kind: 'unauthorized' });
  assert.equal(harness.calls.length, 0);
});

test('공백뿐인 쿠키도 비로그인으로 본다', async () => {
  const { saveQuietHoursAction } = await load();
  resetHarness('   ');
  assert.deepEqual(await saveQuietHoursAction(hours), { kind: 'unauthorized' });
});

test('서버가 401 이면 unauthorized, 그 외 실패는 failed', async () => {
  const { saveQuietHoursAction } = await load();
  harness.impl.updateQuietHours = () => failOf('unauthorized', 401);
  assert.deepEqual(await saveQuietHoursAction(hours), { kind: 'unauthorized' });
  for (const k of ['server', 'network', 'parse', 'noData']) {
    harness.impl.updateQuietHours = () => failOf(k, 500);
    assert.deepEqual(await saveQuietHoursAction(hours), { kind: 'failed' }, k);
  }
});

test('시각 형식이 틀리면 왕복 없이 failed', async () => {
  const { saveQuietHoursAction } = await load();
  const bad = ['24:00', '7:00', '23:07', '23:60', '23:0', '', '23:00:00', '23-00', '2300'];
  for (const start of bad) {
    assert.deepEqual(await saveQuietHoursAction({ ...hours, start }), { kind: 'failed' }, start);
    assert.deepEqual(await saveQuietHoursAction({ ...hours, end: start }), { kind: 'failed' }, start);
  }
  assert.equal(harness.calls.length, 0);
});

test('5분 배수이고 경계 시각(00:00, 23:55)은 통과한다', async () => {
  const { saveQuietHoursAction } = await load();
  harness.impl.updateQuietHours = () => okOf(hours);
  for (const [start, end] of [['00:00', '23:55'], ['10:05', '10:10'], ['09:50', '19:45']]) {
    assert.equal((await saveQuietHoursAction({ enabled: true, start, end })).kind, 'ok', start);
  }
});

test('enabled 가 불리언이 아니면 failed', async () => {
  const { saveQuietHoursAction } = await load();
  assert.deepEqual(await saveQuietHoursAction({ ...hours, enabled: 'true' as unknown as boolean }), { kind: 'failed' });
  assert.deepEqual(await saveQuietHoursAction({ ...hours, enabled: undefined as unknown as boolean }), { kind: 'failed' });
});

test('켠 상태에서 시작과 끝이 같으면 failed, 끈 상태면 허용', async () => {
  const { saveQuietHoursAction } = await load();
  assert.deepEqual(await saveQuietHoursAction({ enabled: true, start: '22:00', end: '22:00' }), { kind: 'failed' });
  assert.equal(harness.calls.length, 0);
  harness.impl.updateQuietHours = () => okOf({ enabled: false, start: '22:00', end: '22:00' });
  assert.equal((await saveQuietHoursAction({ enabled: false, start: '22:00', end: '22:00' })).kind, 'ok');
});
