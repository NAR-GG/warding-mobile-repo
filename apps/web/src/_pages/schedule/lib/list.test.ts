import test from 'node:test';
import assert from 'node:assert/strict';

import type { ScheduleMatch } from 'warding-api';

import { alarmLeagueCodes, isAlarmLeague } from './alarm';
import type { ScheduleFilter } from './filter';
import {
  anchorDate,
  anchorIndex,
  appendGroups,
  applyClientFilters,
  groupByDate,
  orient,
  withToday,
  prependGroups,
} from './list';

const team = (name: string) => ({ teamName: name, teamCode: name, teamImageUrl: '', score: 0 });
const m = (id: string, date: string | null, a = 'T1', b = 'GEN', leagueInfo = 'LCK'): ScheduleMatch => ({
  matchId: id,
  date,
  scheduledTime: '17:00',
  leagueInfo,
  matchTitle: '',
  matchStatus: 'scheduled',
  isSynced: true,
  teamA: team(a),
  teamB: team(b),
  liveStreamUrl: null,
  streamLinks: [],
  sets: [],
  bestOf: null,
});
const f = (over: Partial<ScheduleFilter> = {}): ScheduleFilter => ({
  league: 'ALL',
  teams: [],
  season: 2026,
  sort: 1,
  ...over,
});
const ids = (g: { matches: ScheduleMatch[] }[]) => g.map((x) => x.matches.map((y) => y.matchId));

test('같은 날짜끼리 묶는다', () => {
  const g = groupByDate([m('1', '2026-11-01'), m('2', '2026-11-01'), m('3', '2026-11-02')]);
  assert.deepEqual(ids(g), [['1', '2'], ['3']]);
});

test('이어 붙일 때 경계 날짜는 한 그룹으로 합친다', () => {
  const base = groupByDate([m('1', '2026-11-01'), m('2', '2026-11-02')]);
  const next = groupByDate([m('3', '2026-11-02'), m('4', '2026-11-03')]);
  assert.deepEqual(ids(appendGroups(base, next)), [['1'], ['2', '3'], ['4']]);
  const prev = groupByDate([m('0', '2026-10-31'), m('9', '2026-11-01')]);
  assert.deepEqual(ids(prependGroups(base, prev)), [['0'], ['9', '1'], ['2']]);
});

test('팀 필터: A·B 어느 쪽이든 고른 팀이면 남긴다', () => {
  const ms = [m('1', '2026-11-01', 'T1', 'GEN'), m('2', '2026-11-01', 'KT', 'DK')];
  const out = applyClientFilters(ms, f({ league: 'LCK', teams: ['GEN'] }), {
    today: '2026-11-01',
    leagueName: 'LCK',
  });
  assert.deepEqual(out.map((x) => x.matchId), ['1']);
});

test('오늘 이후: 오늘 이전과 날짜 없는 경기는 뺀다', () => {
  const ms = [m('1', '2026-10-31'), m('2', '2026-11-01'), m('3', null)];
  const out = applyClientFilters(ms, f({ sort: 2 }), { today: '2026-11-01', leagueName: null });
  assert.deepEqual(out.map((x) => x.matchId), ['2']);
});

test('리그 안전망: leagueInfo 가 다르면 뺀다(전체는 거르지 않는다)', () => {
  const ms = [m('1', '2026-11-01', 'T1', 'GEN', 'LCK'), m('2', '2026-11-01', 'T1', 'GEN', 'LPL')];
  assert.equal(applyClientFilters(ms, f({ league: 'LCK' }), { today: '', leagueName: 'LCK' }).length, 1);
  assert.equal(applyClientFilters(ms, f(), { today: '', leagueName: null }).length, 2);
});

test('앵커: 이번 달이면 오늘, 다른 달이면 1일, 날짜를 눌렀으면 그 날짜', () => {
  const today = '2026-11-24';
  assert.equal(anchorDate({ date: null, month: '2026-11', today }), '2026-11-24');
  assert.equal(anchorDate({ date: null, month: '2026-12', today }), '2026-12-01');
  assert.equal(anchorDate({ date: '2026-12-05', month: '2026-12', today }), '2026-12-05');
});

test('최근순은 그룹과 그 안의 경기를 뒤집는다', () => {
  const g = groupByDate([m('1', '2026-11-01'), m('2', '2026-11-01'), m('3', '2026-11-02')]);
  assert.deepEqual(ids(orient(g, 0)), [['3'], ['2', '1']]);
  assert.deepEqual(orient(g, 1).map((x) => x.date), ['2026-11-01', '2026-11-02']);
});

test('처음 보일 위치: 앵커 이상(최근순이면 이하)인 첫 그룹', () => {
  const g = groupByDate([m('1', '2026-11-01'), m('2', '2026-11-05'), m('3', '2026-11-09')]);
  assert.equal(anchorIndex(orient(g, 1), '2026-11-04', 1), 1);
  // 최근순: [11-09, 11-05, 11-01] 에서 11-06 이하인 첫 그룹은 11-05 (인덱스 1).
  assert.equal(anchorIndex(orient(g, 0), '2026-11-06', 0), 1);
  assert.equal(anchorIndex([], '2026-11-04', 1), 0);
});

test('알림 벨: 서버 메타가 있으면 그것만, 없으면 폴백 목록', () => {
  const noMeta = alarmLeagueCodes([{ code: 'LCK', alarm: null }]);
  assert.ok(isAlarmLeague('LCK 2026 Split 1', noMeta));
  assert.ok(!isAlarmLeague('LPL', noMeta));
  const meta = alarmLeagueCodes([
    { code: 'LCK', alarm: false },
    { code: 'LPL', alarm: true },
  ]);
  assert.ok(!isAlarmLeague('LCK', meta));
  assert.ok(isAlarmLeague(' lpl spring', meta));
});

test('withToday: 받은 범위 안이면 오늘 자리에 빈 그룹을 끼우고, 밖이거나 이미 있으면 그대로다', () => {
  const g = (date: string) => ({ date, matches: [] as never[] });
  const asc = [g('2026-10-27'), g('2026-10-29')];
  assert.deepEqual(
    withToday(asc, '2026-10-28', 1).map((x) => x.date),
    ['2026-10-27', '2026-10-28', '2026-10-29'],
  );
  assert.deepEqual(
    withToday([...asc].reverse(), '2026-10-28', 0).map((x) => x.date),
    ['2026-10-29', '2026-10-28', '2026-10-27'],
  );
  assert.equal(withToday(asc, '2026-10-30', 1).length, 2);
  assert.equal(withToday(asc, '2026-10-27', 1).length, 2);
  assert.equal(withToday([], '2026-10-28', 1).length, 0);
});
