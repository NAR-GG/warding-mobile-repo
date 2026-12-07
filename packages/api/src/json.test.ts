// JSON 헬퍼 회귀 테스트 — Dart `(json['x'] as num?)?.toInt() ?? 0` 패턴의 경계.
import assert from 'node:assert/strict';
import test from 'node:test';

import { bool, boolOr, date, isObject, list, num, numList, numOr, obj, serverDate, str, strOr } from './json';

test('isObject: 배열·null·원시값은 객체가 아니다', () => {
  assert.equal(isObject({}), true);
  assert.equal(isObject([]), false);
  assert.equal(isObject(null), false);
  assert.equal(isObject('a'), false);
  assert.equal(isObject(undefined), false);
});

test('num: 숫자·숫자 문자열만 읽고 NaN·Infinity·공백·잡문자열은 null', () => {
  assert.equal(num(3), 3);
  assert.equal(num(0), 0);
  assert.equal(num(-1.5), -1.5);
  assert.equal(num(NaN), null);
  assert.equal(num(Infinity), null);
  assert.equal(num('42'), 42);
  assert.equal(num(' 7 '), 7);
  assert.equal(num('9007199254740993'), 9007199254740992); // 2^53 넘는 int64 는 정밀도를 잃는다(알려진 한계 — id 는 문자열로 다룬다)
  assert.equal(num(''), null);
  assert.equal(num('   '), null);
  assert.equal(num('abc'), null);
  assert.equal(num('Infinity'), null);
  assert.equal(num(null), null);
  assert.equal(num(true), null);
  assert.equal(num([]), null);
});

test('numOr: 0 은 값이라 폴백으로 바뀌지 않는다', () => {
  assert.equal(numOr(0, 9), 0);
  assert.equal(numOr('x', 9), 9);
});

test('str·bool: 타입이 맞을 때만 읽고, 빈 문자열·false 는 값이다', () => {
  assert.equal(str(''), '');
  assert.equal(str(1), null);
  assert.equal(strOr(null, 'd'), 'd');
  assert.equal(strOr('', 'd'), '');
  assert.equal(bool(false), false);
  assert.equal(bool('true'), null);
  assert.equal(boolOr(undefined, true), true);
  assert.equal(boolOr(false, true), false);
});

test('date: 형식이 틀리거나 비면 null, offset 없는 값은 실행 환경 시간대로 읽는다', () => {
  assert.equal(date(null), null);
  assert.equal(date(''), null);
  assert.equal(date('  '), null);
  assert.equal(date('not-a-date'), null);
  assert.equal(date('2026-12-07T00:00:00Z')?.toISOString(), '2026-12-07T00:00:00.000Z');
});

test('serverDate: offset 이 없으면 KST(+09:00), 있으면 그대로', () => {
  assert.equal(serverDate('2026-12-07T09:00:00')?.toISOString(), '2026-12-07T00:00:00.000Z');
  assert.equal(serverDate('2026-12-07T09:00:00Z')?.toISOString(), '2026-12-07T09:00:00.000Z');
  assert.equal(serverDate('2026-12-07T09:00:00+00:00')?.toISOString(), '2026-12-07T09:00:00.000Z');
  assert.equal(serverDate('2026-12-07T09:00:00-05:00')?.toISOString(), '2026-12-07T14:00:00.000Z');
  assert.equal(serverDate('2026-12-07T09:00:00.123')?.toISOString(), '2026-12-07T00:00:00.123Z');
});

test('serverDate: 날짜만 오면 KST 자정으로 본다(`+09:00` 을 붙여 무효가 되지 않는다)', () => {
  assert.equal(serverDate('2026-12-07')?.toISOString(), '2026-12-06T15:00:00.000Z');
});

test('serverDate: 끝이 아닌 곳의 Z·offset 모양은 offset 으로 보지 않는다 / 빈 값·깨진 값은 null', () => {
  // `$` 앵커가 없으면 중간의 `+09:00` 같은 조각도 offset 으로 오인한다.
  assert.equal(serverDate('2026-12-07T09:00:00+09:00 extra'), null);
  assert.equal(serverDate(''), null);
  assert.equal(serverDate(null), null);
  assert.equal(serverDate('garbage'), null);
  assert.equal(serverDate(12345), null);
});

test('list: 배열이 아니면 빈 배열, 객체가 아닌 항목은 건너뛴다', () => {
  assert.deepEqual(list(null, (j) => j), []);
  assert.deepEqual(list({}, (j) => j), []);
  assert.deepEqual(list([{ a: 1 }, null, 3, [1], { a: 2 }], (j) => j.a), [1, 2]);
});

test('numList: 숫자로 못 읽는 원소는 버린다(0 은 남긴다)', () => {
  assert.deepEqual(numList([1, '2', 'x', null, 0, NaN]), [1, 2, 0]);
  assert.deepEqual(numList('nope'), []);
});

test('obj: 객체일 때만 map 을 부른다', () => {
  assert.equal(obj([], () => 1), null);
  assert.equal(obj(null, () => 1), null);
  assert.equal(obj({ a: 1 }, (j) => j.a), 1);
});
