// 뮤테이션 테스트에서 살아남은 list.ts 분기 — 이어 붙이기·클라이언트 필터·앵커 인덱스의 경계.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { ScheduleMatch } from 'warding-api';

import { ALL_LEAGUES, type ScheduleFilter } from './filter';
import { anchorIndex, appendGroups, applyClientFilters, prependGroups, type DayGroup } from './list';

const m = (id: string, date: string | null, extra: Record<string, unknown> = {}) =>
  ({ matchId: id, date, leagueInfo: 'LCK', teamA: { teamName: 'T1' }, teamB: { teamName: 'GEN' }, ...extra }) as unknown as ScheduleMatch;
const g = (date: string | null, ...ids: string[]): DayGroup => ({ date, matches: ids.map((i) => m(i, date)) });
const ids = (gs: readonly DayGroup[]) => gs.map((x) => `${x.date}:${x.matches.map((y) => y.matchId).join('')}`);

test('appendGroups: 빈 next 는 base 의 복사본, 날짜가 다르면 그대로 잇는다', () => {
  const base = [g('2026-12-01', 'a')];
  const r = appendGroups(base, []);
  assert.deepEqual(ids(r), ['2026-12-01:a']);
  assert.notEqual(r, base);
  assert.deepEqual(ids(appendGroups(base, [g('2026-12-02', 'b')])), ['2026-12-01:a', '2026-12-02:b']);
  assert.deepEqual(ids(appendGroups([], [g('2026-12-02', 'b')])), ['2026-12-02:b']);
});

test('appendGroups: 경계 날짜가 같으면 합치고 앞쪽 그룹은 유지한다', () => {
  const r = appendGroups([g('2026-12-01', 'a'), g('2026-12-02', 'b')], [g('2026-12-02', 'c'), g('2026-12-03', 'd')]);
  assert.deepEqual(ids(r), ['2026-12-01:a', '2026-12-02:bc', '2026-12-03:d']);
});

test('prependGroups: 빈 prev 는 복사본, 다르면 앞에 붙이고, 같으면 합친다(과거 → 현재 순)', () => {
  const base = [g('2026-12-02', 'b'), g('2026-12-03', 'c')];
  const r = prependGroups(base, []);
  assert.deepEqual(ids(r), ['2026-12-02:b', '2026-12-03:c']);
  assert.notEqual(r, base);
  assert.deepEqual(ids(prependGroups(base, [g('2026-12-01', 'a')])), ['2026-12-01:a', '2026-12-02:b', '2026-12-03:c']);
  assert.deepEqual(ids(prependGroups([], [g('2026-12-01', 'a')])), ['2026-12-01:a']);
  assert.deepEqual(
    ids(prependGroups(base, [g('2026-11-30', 'x'), g('2026-12-02', 'a')])),
    ['2026-11-30:x', '2026-12-02:ab', '2026-12-03:c'],
  );
});

const filter = (o: Partial<ScheduleFilter> = {}): ScheduleFilter => ({ league: ALL_LEAGUES, teams: [], season: 2026, sort: 1, ...o });
const run = (ms: ScheduleMatch[], f: ScheduleFilter, leagueName: string | null = null) =>
  applyClientFilters(ms, f, { today: '2026-12-07', leagueName }).map((x) => x.matchId);

test('applyClientFilters: 오늘 이후(sort 2)만 오늘 이전·날짜 없음을 뺀다, 오늘 자체는 남긴다', () => {
  const ms = [m('old', '2026-12-06'), m('today', '2026-12-07'), m('nul', null), m('new', '2026-12-08')];
  assert.deepEqual(run(ms, filter({ sort: 2 })), ['today', 'new']);
  assert.deepEqual(run(ms, filter({ sort: 1 })), ['old', 'today', 'nul', 'new']);
  assert.deepEqual(run(ms, filter({ sort: 0 })), ['old', 'today', 'nul', 'new']);
});

test('applyClientFilters: 리그 안전망 — 다른 리그만 뺀다(전체·이름 모름·leagueInfo 빈 값은 통과)', () => {
  const ms = [m('lck', '2026-12-07', { leagueInfo: 'LCK' }), m('lpl', '2026-12-07', { leagueInfo: 'LPL' }), m('none', '2026-12-07', { leagueInfo: '' })];
  assert.deepEqual(run(ms, filter({ league: 'LCK' }), 'LCK'), ['lck', 'none']);
  assert.deepEqual(run(ms, filter({ league: ALL_LEAGUES }), 'LCK'), ['lck', 'lpl', 'none']);
  assert.deepEqual(run(ms, filter({ league: 'LCK' }), null), ['lck', 'lpl', 'none']);
});

test('applyClientFilters: 팀은 A·B 어느 쪽이든 이름이 맞으면 통과', () => {
  const ms = [
    m('1', '2026-12-07', { teamA: { teamName: 'T1' }, teamB: { teamName: 'GEN' } }),
    m('2', '2026-12-07', { teamA: { teamName: 'HLE' }, teamB: { teamName: 'T1' } }),
    m('3', '2026-12-07', { teamA: { teamName: 'HLE' }, teamB: { teamName: 'DK' } }),
  ];
  assert.deepEqual(run(ms, filter({ league: 'LCK', teams: ['T1'] })), ['1', '2']);
  assert.deepEqual(run(ms, filter({ league: 'LCK', teams: ['DK', 'GEN'] })), ['1', '3']);
});

const days = (...ds: (string | null)[]) => ds.map((d) => g(d, d ?? 'null'));

test('anchorIndex(오늘·오래된 순): 오늘 이하 중 마지막, 같은 날은 포함, 전부 미래면 첫 그룹', () => {
  const o = days('2026-12-01', '2026-12-05', '2026-12-07', '2026-12-10');
  assert.equal(anchorIndex(o, '2026-12-07', 1, true), 2);
  assert.equal(anchorIndex(o, '2026-12-08', 1, true), 2);
  assert.equal(anchorIndex(o, '2026-12-06', 1, true), 1);
  assert.equal(anchorIndex(o, '2026-11-01', 1, true), 0);
  assert.equal(anchorIndex(days('2026-12-10'), '2026-12-07', 1, true), 0);
  assert.equal(anchorIndex(days(null, '2026-12-05'), '2026-12-07', 1, true), 1);
});

test('anchorIndex(오늘 아님·다른 정렬): 앵커 이상(최근순은 이하) 첫 그룹, 같은 날 포함, 없으면 0', () => {
  const asc = days('2026-12-01', '2026-12-05', '2026-12-07', '2026-12-10');
  assert.equal(anchorIndex(asc, '2026-12-05', 1, false), 1);
  assert.equal(anchorIndex(asc, '2026-12-06', 1, false), 2);
  assert.equal(anchorIndex(asc, '2027-01-01', 1, false), 0);
  assert.equal(anchorIndex(asc, '2026-12-06', 2, true), 2); // sort 2 는 오늘 규칙을 안 쓴다
  const desc = days('2026-12-10', '2026-12-07', '2026-12-05', '2026-12-01');
  assert.equal(anchorIndex(desc, '2026-12-07', 0, false), 1);
  assert.equal(anchorIndex(desc, '2026-12-07', 0, true), 1); // sort 0 도 오늘 규칙 제외
  assert.equal(anchorIndex(desc, '2026-12-06', 0, false), 2);
  assert.equal(anchorIndex(desc, '2020-01-01', 0, false), 0);
  assert.equal(anchorIndex([], '2026-12-07', 1, true), 0);
  assert.equal(anchorIndex(days(null, null), '2026-12-07', 1, false), 0);
});
