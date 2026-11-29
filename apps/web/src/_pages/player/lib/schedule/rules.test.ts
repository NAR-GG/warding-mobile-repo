import assert from 'node:assert/strict';
import test from 'node:test';

import {
  addDays,
  daysFromToday,
  filterByCategory,
  groupByDate,
  kstDateKey,
  normalizeLink,
  reportToEvent,
  splitByRange,
  validateReport,
} from './rules';
import type { ScheduleEvent, ScheduleReport } from './types';

const ev = (
  id: string,
  date: string,
  time: string | null,
  category: ScheduleEvent['category'] = 'event',
): ScheduleEvent => ({
  id, origin: 'fan', category, date, time, endTime: null, title: id, versus: null,
  subtitle: null, place: null, link: null, reporter: null, status: 'published',
});

test('날짜 계산: 월·연 경계', () => {
  assert.equal(addDays('2026-11-29', 3), '2026-12-02');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('KST 날짜: UTC 15시는 이미 다음 날', () => {
  assert.equal(kstDateKey(new Date('2026-11-29T15:00:00Z')), '2026-11-30');
  assert.equal(kstDateKey(new Date('2026-11-29T14:59:00Z')), '2026-11-29');
});

test('오늘로부터 며칠', () => {
  assert.equal(daysFromToday('2026-11-30', '2026-11-29'), 1);
  assert.equal(daysFromToday('2026-11-28', '2026-11-29'), -1);
});

test('groupByDate: 일정 있는 날만, 날짜·시간순, 시간 미정은 그날 맨 앞', () => {
  const g = groupByDate([
    ev('c', '2026-12-02', '10:00'), ev('b', '2026-12-01', '18:00'),
    ev('a', '2026-12-01', null), ev('d', '2026-12-02', '09:00'),
  ]);
  assert.deepEqual(g.map((x) => x.date), ['2026-12-01', '2026-12-02']);
  assert.deepEqual(g[0]?.events.map((e) => e.id), ['a', 'b']);
  assert.deepEqual(g[1]?.events.map((e) => e.id), ['d', 'c']);
  assert.deepEqual(groupByDate([]), []);
});

test('종류 필터: null 은 전체', () => {
  const l = [ev('a', '2026-12-01', null, 'match'), ev('b', '2026-12-01', null, 'event')];
  assert.equal(filterByCategory(l, null).length, 2);
  assert.deepEqual(filterByCategory(l, 'match').map((e) => e.id), ['a']);
});

test('기간: 오늘·4주 마지막 날은 안, 그 뒤는 더 보기, 어제는 지난 일정', () => {
  const r = splitByRange(
    [ev('y', '2026-11-28', null), ev('t', '2026-11-29', null), ev('e', '2026-12-27', null), ev('l', '2026-12-28', null)],
    '2026-11-29',
  );
  assert.deepEqual(r.past.map((e) => e.id), ['y']);
  assert.deepEqual(r.upcoming.map((e) => e.id), ['t', 'e']);
  assert.deepEqual(r.later.map((e) => e.id), ['l']);
});

const ok: ScheduleReport = {
  kind: 'fanmeeting', title: ' 팬사인회 ', date: '2026-12-05', time: '13:00', place: ' 코엑스 ', link: 'example.com/notice',
};

test('제보: 통과하면 검토 중 카드(공백 정리·스킴 보정)', () => {
  assert.deepEqual(validateReport(ok, '2026-11-29'), {});
  const e = reportToEvent(ok, 'x', '2026-11-29');
  assert.ok(e !== null);
  assert.equal(e.status, 'pending');
  assert.equal(e.category, 'event');
  assert.equal(e.title, '팬사인회');
  assert.equal(e.place, '코엑스');
  assert.equal(e.link, 'https://example.com/notice');
});

test('제보: 필수 누락·지난 날짜·잘못된 링크·긴 제목', () => {
  assert.deepEqual(validateReport({}, '2026-11-29'), { kind: true, title: true, date: true, link: true });
  assert.deepEqual(validateReport({ ...ok, date: '2026-11-28' }, '2026-11-29'), { date: true });
  assert.deepEqual(validateReport({ ...ok, link: 'javascript:alert(1)' }, '2026-11-29'), { link: true });
  assert.deepEqual(validateReport({ ...ok, title: 'x'.repeat(41) }, '2026-11-29'), { title: true });
  assert.equal(reportToEvent({ ...ok, title: '' }, 'x', '2026-11-29'), null);
});

test('링크는 http(s)만, 도메인에 점 필요', () => {
  assert.equal(normalizeLink('ftp://a.com'), null);
  assert.equal(normalizeLink('localhost'), null);
  assert.equal(normalizeLink('http://a.com/x'), 'http://a.com/x');
  assert.equal(normalizeLink(''), null);
});
