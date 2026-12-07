import assert from 'node:assert/strict';
import test from 'node:test';

import { addDays, kstDateKey } from './rules';
import { mockScheduleSource } from './source';

const NOW = new Date('2026-12-06T20:00:00.000Z');

test('비로그인은 공개 일정 다섯 건이고 검토 중이 없다', async () => {
  const list = await mockScheduleSource.list({ playerId: 3, loggedIn: false, now: NOW });
  assert.equal(list.length, 5);
  assert.ok(list.every((e) => e.status === 'published'));
  assert.ok(!list.some((e) => e.id.endsWith('-mine')));
});

test('로그인이면 본인 제보(검토 중) 한 건이 더 붙는다', async () => {
  const list = await mockScheduleSource.list({ playerId: 3, loggedIn: true, now: NOW });
  assert.equal(list.length, 6);
  const mine = list.filter((e) => e.status === 'pending');
  assert.equal(mine.length, 1);
  assert.equal(mine[0]?.id, 'mock-3-mine');
  assert.equal(mine[0]?.origin, 'fan');
  assert.equal(mine[0]?.date, '2026-12-17');
});

test('날짜는 오늘(KST 기본) 기준 상대값 +3 +3 +8 +40 -6', async () => {
  const list = await mockScheduleSource.list({ playerId: 3, loggedIn: false, now: NOW });
  assert.equal(kstDateKey(NOW), '2026-12-07');
  assert.deepEqual(
    list.map((e) => [e.id, e.date]),
    [
      ['mock-3-stream', '2026-12-10'],
      ['mock-3-screening', '2026-12-10'],
      ['mock-3-guest', '2026-12-15'],
      ['mock-3-far1', '2027-01-16'],
      ['mock-3-past', '2026-12-01'],
    ],
  );
});

test('utcOffset 을 주면 그 시간대의 오늘이 기준이다', async () => {
  const kst = await mockScheduleSource.list({ playerId: 1, loggedIn: false, now: NOW });
  const la = await mockScheduleSource.list({ playerId: 1, loggedIn: false, now: NOW, utcOffset: -480 });
  assert.equal(kst[0]?.date, addDays('2026-12-07', 3));
  assert.equal(la[0]?.date, addDays('2026-12-06', 3));
  assert.equal(la[4]?.date, '2026-11-30');
});

test('id 에 선수 id 가 들어간다', async () => {
  const a = await mockScheduleSource.list({ playerId: 11, loggedIn: false, now: NOW });
  const b = await mockScheduleSource.list({ playerId: 12, loggedIn: false, now: NOW });
  assert.ok(a.every((e) => e.id.startsWith('mock-11-')));
  assert.ok(b.every((e) => e.id.startsWith('mock-12-')));
});

test('종류·출처·시간 값', async () => {
  const list = await mockScheduleSource.list({ playerId: 1, loggedIn: false, now: NOW });
  assert.deepEqual(
    list.map((e) => [e.origin, e.category, e.time, e.endTime]),
    [
      ['official', 'broadcast', '18:00', null],
      ['fan', 'support', '14:00', '19:00'],
      ['fan', 'broadcast', '20:00', null],
      ['official', 'event', '15:00', null],
      ['official', 'event', '13:00', null],
    ],
  );
});

test('예시 일정에 경기(versus)·부제는 없다', async () => {
  const list = await mockScheduleSource.list({ playerId: 1, loggedIn: true, now: NOW });
  assert.ok(list.every((e) => e.versus === null && e.subtitle === null));
  assert.ok(list.every((e) => e.category !== 'match'));
});

test('제보자는 팬 일정 두 건에만 있고 링크·장소는 일부에만 있다', async () => {
  const list = await mockScheduleSource.list({ playerId: 1, loggedIn: false, now: NOW });
  assert.deepEqual(
    list.map((e) => e.reporter),
    [null, '도란바라기', '탑신병자', null, null],
  );
  assert.deepEqual(
    list.map((e) => e.place),
    [null, '홍대 ○○ 상영관', null, '코엑스 ○홀', '성수 ○○ 스튜디오'],
  );
  assert.deepEqual(
    list.map((e) => e.link),
    ['youtube.com/@official', null, '방송인 공지 링크', null, null],
  );
});
