import assert from 'node:assert/strict';
import test from 'node:test';

import type { PlayerScheduleItem } from 'warding-api';

import {
  REPORT_KIND_SERVER,
  fanCategory,
  scheduleRange,
  toScheduleEvent,
  toScheduleEvents,
} from './source';
import { REPORT_KINDS } from './types';

const HOST = 'https://api.nar.kr';
const KST = 540;

const match: PlayerScheduleItem = {
  type: 'MATCH',
  id: '117682466380217580',
  date: '2027-01-16',
  time: '03:15',
  title: '1주 차 | MKOI vs KC',
  category: 'LEC',
  place: null,
  sourceUrl: null,
  status: 'unstarted',
  match: {
    blue: { code: 'MKOI', name: 'Movistar KOI', imageUrl: '/img/mkoi.png' },
    red: { code: 'KC', name: 'Karmine Corp', imageUrl: null },
  },
};
const fan = (over: Partial<PlayerScheduleItem> = {}): PlayerScheduleItem => ({
  type: 'FAN',
  id: '7',
  date: '2026-12-12',
  time: '14:05',
  title: '응원 상영회',
  category: 'FAN_SUPPORT',
  place: '홍대',
  sourceUrl: 'https://example.com/n',
  status: 'PENDING',
  match: null,
  ...over,
});

test('경기: 공식·match, 블루=home 레드=away, 부제는 리그 · 라운드, 로고 경로는 API 호스트로 푼다', () => {
  const e = toScheduleEvent(match, KST, HOST);
  assert.equal(e.id, 'match-117682466380217580');
  assert.equal(e.origin, 'official');
  assert.equal(e.category, 'match');
  assert.equal(e.status, 'published');
  assert.equal(e.versus?.home.code, 'MKOI');
  assert.equal(e.versus?.home.logoUrl, `${HOST}/img/mkoi.png`);
  assert.equal(e.versus?.away.code, 'KC');
  assert.equal(e.versus?.away.logoUrl, null);
  assert.equal(e.subtitle, 'LEC · 1주 차');
  assert.equal(e.place, null);
  assert.equal(e.link, null);
  assert.deepEqual([e.date, e.time], ['2027-01-16', '03:15']);
});

test('경기 부제: 제목에 | 가 없으면 리그명만, 리그도 없으면 null', () => {
  assert.equal(toScheduleEvent({ ...match, title: 'MKOI vs KC' }, KST, HOST).subtitle, 'LEC');
  assert.equal(toScheduleEvent({ ...match, title: 'MKOI vs KC', category: null }, KST, HOST).subtitle, null);
  assert.equal(toScheduleEvent({ ...match, match: null }, KST, HOST).versus, null);
});

test('팬 일정: 팬·종류 접기·장소·링크, PENDING 은 검토 중, 그 외는 공개', () => {
  const p = toScheduleEvent(fan(), KST, HOST);
  assert.equal(p.id, 'fan-7');
  assert.equal(p.origin, 'fan');
  assert.equal(p.category, 'support');
  assert.equal(p.status, 'pending');
  assert.equal(p.place, '홍대');
  assert.equal(p.link, 'https://example.com/n');
  assert.equal(p.reporter, null);
  assert.equal(toScheduleEvent(fan({ status: 'pending' }), KST, HOST).status, 'pending');
  assert.equal(toScheduleEvent(fan({ status: 'APPROVED' }), KST, HOST).status, 'published');
  assert.equal(toScheduleEvent(fan({ status: null }), KST, HOST).status, 'published');
});

test('팬 일정: 빈 장소·링크는 null', () => {
  const e = toScheduleEvent(fan({ place: '  ', sourceUrl: '' }), KST, HOST);
  assert.equal(e.place, null);
  assert.equal(e.link, null);
});

test('서버 종류 → 화면 종류: 제보 시트와 같은 접기, 모르는 값·null 은 event', () => {
  assert.equal(fanCategory('BROADCAST'), 'broadcast');
  assert.equal(fanCategory('INTERVIEW'), 'broadcast');
  assert.equal(fanCategory('FANMEET'), 'event');
  assert.equal(fanCategory('COLLAB'), 'event');
  assert.equal(fanCategory('FAN_SUPPORT'), 'support');
  assert.equal(fanCategory('SOMETHING_NEW'), 'event');
  assert.equal(fanCategory(null), 'event');
});

test('제보 종류 다섯 개가 모두 서버 값에 대응하고 서로 겹치지 않는다', () => {
  const values = REPORT_KINDS.map((k) => REPORT_KIND_SERVER[k]);
  assert.deepEqual(values, ['BROADCAST', 'FANMEET', 'FAN_SUPPORT', 'COLLAB', 'INTERVIEW']);
  assert.equal(new Set(values).size, 5);
});

test('시각 있는 일정은 KST 순간으로 보고 기기 시간대로 옮긴다', () => {
  // KST 2026-12-12 14:05 = 05:05Z
  assert.deepEqual(
    (({ date, time }) => [date, time])(toScheduleEvent(fan({ status: null }), 0, HOST)),
    ['2026-12-12', '05:05'],
  );
  // UTC-8 → 전날 21:05
  assert.deepEqual(
    (({ date, time }) => [date, time])(toScheduleEvent(fan({ status: null }), -480, HOST)),
    ['2026-12-11', '21:05'],
  );
  // UTC+14 → 다음 날로 넘어간다(KST 23:30 = 14:30Z → 28:30)
  assert.deepEqual(
    (({ date, time }) => [date, time])(toScheduleEvent(fan({ time: '23:30' }), 840, HOST)),
    ['2026-12-13', '04:30'],
  );
});

test('시간 미정 일정은 날짜를 그대로 둔다(시간대로 옮길 순간이 없다)', () => {
  const e = toScheduleEvent(fan({ time: null }), -480, HOST);
  assert.deepEqual([e.date, e.time], ['2026-12-12', null]);
});

test('목록 변환은 순서를 지킨다', () => {
  const list = toScheduleEvents([match, fan()], KST, HOST);
  assert.deepEqual(list.map((e) => e.id), ['match-117682466380217580', 'fan-7']);
});

test('받는 기간: 지난 2주부터 62일(서버 상한) — 63일째는 서버가 400 이다', () => {
  const { from, to } = scheduleRange('2026-12-08');
  assert.equal(from, '2026-11-24');
  assert.equal(to, '2027-01-25');
  assert.equal((Date.parse(to) - Date.parse(from)) / 86_400_000, 62);
});
