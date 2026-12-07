// schedule/rules.ts 경계 — 정렬 순서·링크 정규화·제보 검증·카드 변환.
import assert from 'node:assert/strict';
import test from 'node:test';

import { groupByDate, kstTime, normalizeLink, reportToEvent, validateReport } from './rules';
import type { ScheduleEvent, ScheduleReport } from './types';

const ev = (id: string, date: string, time: string | null): ScheduleEvent => ({
  id, origin: 'official', category: 'match', date, time, endTime: null, title: id,
  versus: null, subtitle: null, place: null, link: null, reporter: null, status: 'published',
});
const order = (events: ScheduleEvent[]) => groupByDate(events).flatMap((g) => g.events.map((e) => e.id));

test('kstTime: UTC 에 9시간을 더한 HH:mm', () => {
  assert.equal(kstTime(new Date('2026-12-07T15:05:00Z')), '00:05');
  assert.equal(kstTime(new Date('2026-12-07T09:30:00Z')), '18:30');
});

test('정렬: 날짜 → 시간(미정은 맨 앞) → id, 어느 입력 순서에서도 같다', () => {
  const a = ev('a', '2026-12-02', '10:00');
  const b = ev('b', '2026-12-01', '18:00');
  const c = ev('c', '2026-12-02', null);
  const d = ev('d', '2026-12-02', '10:00');
  const e = ev('e', '2026-12-02', '09:00');
  const want = ['b', 'c', 'e', 'a', 'd'];
  assert.deepEqual(order([a, b, c, d, e]), want);
  assert.deepEqual(order([e, d, c, b, a]), want);
  assert.deepEqual(order([d, a, b, e, c]), want);
  assert.deepEqual(groupByDate([a, b, c, d, e]).map((g) => g.date), ['2026-12-01', '2026-12-02']);
});

test('normalizeLink: 공백 제거·스킴 보정·http 허용·점 없는 호스트·다른 스킴 거부', () => {
  assert.equal(normalizeLink(''), null);
  assert.equal(normalizeLink('   '), null);
  assert.equal(normalizeLink('  example.com/a  '), 'https://example.com/a');
  assert.equal(normalizeLink('http://example.com'), 'http://example.com/');
  assert.equal(normalizeLink('HTTPS://Example.com'), 'https://example.com/');
  assert.equal(normalizeLink('ftp://example.com'), null);
  assert.equal(normalizeLink('javascript:alert(1)'), null);
  assert.equal(normalizeLink('localhost'), null);
  assert.equal(normalizeLink('http://[::1]'), null);
});

const good: ScheduleReport = { kind: 'broadcast', title: '방송', date: '2026-12-07', time: '', place: '', link: 'a.com' };

test('validateReport: 오늘은 통과·어제는 실패, 날짜 형식은 앵커까지 엄격', () => {
  assert.deepEqual(validateReport(good, '2026-12-07'), {});
  assert.deepEqual(validateReport(good, '2026-12-08'), { date: true });
  assert.deepEqual(validateReport({ ...good, date: 'x2026-12-09' }, '2026-12-07'), { date: true });
  assert.deepEqual(validateReport({ ...good, date: '2026-12-09x' }, '2026-12-07'), { date: true });
  assert.deepEqual(validateReport({ ...good, date: undefined }, '2026-12-07'), { date: true });
});

test('validateReport: 제목은 공백만이면 실패, 40자는 통과·41자는 실패(코드포인트 기준)', () => {
  assert.equal(validateReport({ ...good, title: '   ' }, '2026-12-07').title, true);
  assert.equal(validateReport({ ...good, title: ' ' + 'a'.repeat(40) + ' ' }, '2026-12-07').title, undefined);
  assert.equal(validateReport({ ...good, title: 'a'.repeat(41) }, '2026-12-07').title, true);
  assert.equal(validateReport({ ...good, title: '😀'.repeat(40) }, '2026-12-07').title, undefined);
  assert.equal(validateReport({ ...good, title: undefined }, '2026-12-07').title, true);
});

test('validateReport: 빈 객체는 종류·제목·날짜·링크 모두 필요, 링크가 없으면 실패', () => {
  assert.deepEqual(validateReport({}, '2026-12-07'), { kind: true, title: true, date: true, link: true });
  assert.deepEqual(validateReport({ ...good, link: undefined }, '2026-12-07'), { link: true });
});

test('reportToEvent: 시간·장소가 비면 null, 값이 있으면 다듬어 싣는다, 검증 실패면 null', () => {
  const e = reportToEvent({ ...good, time: '', place: '   ', title: ' 제목 ' }, 'id1', '2026-12-07');
  assert.equal(e?.time, null);
  assert.equal(e?.place, null);
  assert.equal(e?.title, '제목');
  assert.equal(e?.link, 'https://a.com/');
  assert.equal(e?.category, 'broadcast');
  assert.equal(e?.origin, 'fan');
  assert.equal(e?.status, 'pending');
  const f = reportToEvent({ ...good, time: '19:30', place: ' 서울 ' }, 'id2', '2026-12-07');
  assert.equal(f?.time, '19:30');
  assert.equal(f?.place, '서울');
  assert.equal(reportToEvent({ ...good, title: '' }, 'id3', '2026-12-07'), null);
  assert.equal(reportToEvent({ ...good, kind: 'interview' }, 'i', '2026-12-07')?.category, 'broadcast');
  assert.equal(reportToEvent({ ...good, kind: 'collab' }, 'i', '2026-12-07')?.category, 'event');
});
