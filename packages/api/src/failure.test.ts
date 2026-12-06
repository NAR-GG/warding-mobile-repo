// 실패 분류 회귀 테스트 — Dart `failure_mapper.dart` 의 분기와 같아야 한다.
import assert from 'node:assert/strict';
import test from 'node:test';

import { err, failureFromStatus, noDataFailure, ok, serverFailure, toFailure } from './failure';

test('401·403 은 unauthorized, 그 외 상태는 server + 상태코드', () => {
  assert.deepEqual(failureFromStatus(401, 'c'), { kind: 'unauthorized', cause: 'c' });
  assert.equal(failureFromStatus(403).kind, 'unauthorized');
  for (const s of [400, 402, 404, 500, 502]) {
    const f = failureFromStatus(s, 'x');
    assert.equal(f.kind, 'server', String(s));
    assert.equal(f.statusCode, s);
    assert.equal(f.cause, 'x');
  }
});

test('serverFailure: 상태 코드가 없으면 statusCode 키 자체가 없다', () => {
  assert.equal('statusCode' in serverFailure(undefined, 'c'), false);
  assert.equal(serverFailure(0).statusCode, 0);
});

test('ok / err / noData 는 판별 유니온이다', () => {
  assert.deepEqual(ok(3), { ok: true, value: 3 });
  assert.deepEqual(err(noDataFailure()), { ok: false, failure: { kind: 'noData', cause: undefined } });
});

test('toFailure: SyntaxError 는 parse', () => {
  const e = new SyntaxError('x');
  assert.deepEqual(toFailure(e), { kind: 'parse', cause: e });
});

test('toFailure: 취소(AbortError)와 타임아웃(TimeoutError)은 network', () => {
  assert.equal(toFailure(new DOMException('a', 'AbortError')).kind, 'network');
  assert.equal(toFailure(new DOMException('t', 'TimeoutError')).kind, 'network');
});

test('toFailure: 다른 이름의 DOMException 은 network 가 아니라 server', () => {
  const f = toFailure(new DOMException('x', 'DataCloneError'));
  assert.equal(f.kind, 'server');
  assert.equal(f.statusCode, undefined);
});

test('toFailure: fetch 의 TypeError 는 network, 그 밖의 값은 server(상태 코드 없음)', () => {
  const t = new TypeError('fetch failed');
  assert.deepEqual(toFailure(t), { kind: 'network', cause: t });
  assert.deepEqual(toFailure('boom'), { kind: 'server', cause: 'boom' });
  assert.equal(toFailure(new Error('e')).kind, 'server');
});
