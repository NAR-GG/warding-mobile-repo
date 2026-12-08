import assert from 'node:assert/strict';
import test from 'node:test';

import { toServerReport } from './reportInput';

const ok = { kind: 'support', title: ' 생일카페 오픈 ', date: '2026-12-20', time: '14:30', place: ' 홍대 ', link: 'example.com/n' };

test('통과하면 서버 모양: 종류는 서버 값, 문자열은 다듬고, 링크는 https 를 붙인다', () => {
  assert.deepEqual(toServerReport(ok), {
    category: 'FAN_SUPPORT',
    title: '생일카페 오픈',
    date: '2026-12-20',
    time: '14:30',
    place: '홍대',
    sourceUrl: 'https://example.com/n',
  });
});

test('시간·장소가 비면 null(선택 항목)', () => {
  const r = toServerReport({ ...ok, time: '', place: '  ' });
  assert.equal(r?.time, null);
  assert.equal(r?.place, null);
});

test('종류 다섯 개가 모두 변환된다', () => {
  const got = ['broadcast', 'fanmeeting', 'support', 'collab', 'interview'].map(
    (kind) => toServerReport({ ...ok, kind })?.category,
  );
  assert.deepEqual(got, ['BROADCAST', 'FANMEET', 'FAN_SUPPORT', 'COLLAB', 'INTERVIEW']);
});

test('필수가 어긋나면 null: 종류·제목·날짜·출처 링크', () => {
  assert.equal(toServerReport({ ...ok, kind: 'match' }), null);
  assert.equal(toServerReport({ ...ok, kind: undefined }), null);
  assert.equal(toServerReport({ ...ok, title: '   ' }), null);
  assert.equal(toServerReport({ ...ok, title: '가'.repeat(41) }), null);
  assert.equal(toServerReport({ ...ok, date: '' }), null);
  assert.equal(toServerReport({ ...ok, link: '' }), null);
  assert.equal(toServerReport({ ...ok, link: 'javascript:alert(1)' }), null);
  assert.equal(toServerReport({ ...ok, link: 'ftp://example.com/x' }), null);
});

test('존재하지 않는 날짜·이상한 시간·긴 장소·긴 링크는 null', () => {
  assert.equal(toServerReport({ ...ok, date: '2026-02-31' }), null);
  assert.equal(toServerReport({ ...ok, date: '2026-13-01' }), null);
  assert.equal(toServerReport({ ...ok, date: '12/20/2026' }), null);
  assert.equal(toServerReport({ ...ok, time: '24:00' }), null);
  assert.equal(toServerReport({ ...ok, time: '9:30' }), null);
  assert.equal(toServerReport({ ...ok, place: '가'.repeat(41) }), null);
  assert.equal(toServerReport({ ...ok, link: `https://example.com/${'a'.repeat(600)}` }), null);
});

test('객체가 아니거나 필드 타입이 틀리면 null', () => {
  assert.equal(toServerReport(null), null);
  assert.equal(toServerReport('x'), null);
  assert.equal(toServerReport({ ...ok, title: 5 }), null);
  assert.equal(toServerReport({ ...ok, time: null }), null);
});

test('지난 날짜는 서버 액션이 막지 않는다(서버 시계가 판단) — 화면 검증이 막는다', () => {
  assert.notEqual(toServerReport({ ...ok, date: '2020-01-01' }), null);
});
