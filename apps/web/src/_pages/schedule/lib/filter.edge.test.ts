// 뮤테이션 테스트에서 살아남은 분기를 고정한다 — URL 쿼리·저장값 해석의 경계.
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ALL_LEAGUES,
  filterFromSearch,
  hasFilterParams,
  latestSeason,
  parseSavedFilter,
  resolveFilter,
  sameFilter,
} from './filter';

const leagues = [
  { code: 'LCK', name: 'LCK 정규' },
  { code: 'LPL', name: 'LPL' },
];
const opts = { leagues, seasonYears: [2025, 2026], thisYear: 2026 };
const f = (o: Partial<Parameters<typeof sameFilter>[0]> = {}) => ({ league: 'LCK', teams: ['T1', 'GEN'], season: 2026, sort: 1 as const, ...o });

test('hasFilterParams: 하나만 있어도 true, 없으면 false', () => {
  assert.equal(hasFilterParams({}), false);
  assert.equal(hasFilterParams({ league: 'LCK' }), true);
  assert.equal(hasFilterParams({ season: '2026' }), true);
  assert.equal(hasFilterParams({ sort: '1' }), true);
  assert.equal(hasFilterParams({ team: 'T1' }), true);
  assert.equal(hasFilterParams({ team: [] }), true);
});

test('정렬: 0·2 는 숫자/문자열 모두, 그 밖은 기본(1)', () => {
  const s = (sort: unknown) => resolveFilter({ sort }, opts).sort;
  assert.equal(s('0'), 0);
  assert.equal(s(0), 0);
  assert.equal(s('2'), 2);
  assert.equal(s(2), 2);
  assert.equal(s('1'), 1);
  assert.equal(s(1), 1);
  assert.equal(s(undefined), 1);
  assert.equal(s('x'), 1);
  assert.equal(s(''), 1);
  assert.equal(s(3), 1);
});

test('latestSeason: 빈 목록이면 올해, 아니면 최댓값', () => {
  assert.equal(latestSeason([], 2026), 2026);
  assert.equal(latestSeason([2024, 2026, 2025], 2030), 2026);
  assert.equal(latestSeason([2020], 2030), 2020);
});

test('latestSeason: 백엔드가 미리 넣은 다음 해 시즌은 기본으로 쓰지 않는다(올해 이하 중 최근)', () => {
  assert.equal(latestSeason([2027, 2026, 2025], 2026), 2026);
  assert.equal(latestSeason([2027], 2026), 2027); // 전부 미래면 가장 가까운 것
  assert.equal(latestSeason([2028, 2027], 2026), 2027);
});

test('시즌: 2027 은 목록에 있으면 직접 고를 수 있고, 안 고르면 기본은 올해다', () => {
  const o = { leagues: [], seasonYears: [2025, 2026, 2027], thisYear: 2026 };
  assert.equal(resolveFilter({ season: '2027' }, o).season, 2027);
  assert.equal(resolveFilter({}, o).season, 2026);
});

test('시즌: 목록에 있는 정수만, 목록이 비면 최근(=올해)만 허용', () => {
  const s = (season: unknown, o = opts) => resolveFilter({ season }, o).season;
  assert.equal(s('2025'), 2025);
  assert.equal(s(2025), 2025);
  assert.equal(s('2024'), 2026);
  assert.equal(s('2026.5'), 2026);
  assert.equal(s('abc'), 2026);
  assert.equal(s(''), 2026);
  assert.equal(s(undefined), 2026);
  const empty = { ...opts, seasonYears: [] as number[] };
  assert.equal(s('2026', empty), 2026);
  assert.equal(s('2020', empty), 2026);
  assert.equal(s('2027', { ...empty, thisYear: 2027 }), 2027);
});

test('팀: 문자열만·공백·"전체" 제거, 중복 제거 뒤 30개로 자른다, 전체 리그에서는 비운다', () => {
  const t = (teams: unknown, league: unknown = 'LCK') => resolveFilter({ league, teams }, opts).teams;
  assert.deepEqual(t(['  ', '전체', 'T1', 'T1', 3, null, ' GEN ']), ['T1', ' GEN ']);
  assert.deepEqual(t('T1'), []);
  assert.deepEqual(t(undefined), []);
  assert.deepEqual(t(['T1'], 'ALL'), []);
  assert.deepEqual(t(['T1'], 'NOPE'), []);
  const many = Array.from({ length: 40 }, (_, i) => `team${i}`);
  assert.equal(t(many).length, 30);
  assert.deepEqual(t([...many, ...many]).slice(-1), ['team29']);
});

test('리그: 목록에 있는 코드만, 문자열이 아니면 전체', () => {
  assert.equal(resolveFilter({ league: 'LPL' }, opts).league, 'LPL');
  assert.equal(resolveFilter({ league: 'XXX' }, opts).league, ALL_LEAGUES);
  assert.equal(resolveFilter({ league: 3 }, opts).league, ALL_LEAGUES);
});

test('filterFromSearch: team 이 문자열·배열·없음', () => {
  assert.deepEqual(filterFromSearch({ league: 'LCK', team: 'T1' }, opts).teams, ['T1']);
  assert.deepEqual(filterFromSearch({ league: 'LCK', team: ['T1', 'GEN'] }, opts).teams, ['T1', 'GEN']);
  assert.deepEqual(filterFromSearch({ league: 'LCK' }, opts).teams, []);
});

test('sameFilter: 필드 하나만 달라도 다르고, 팀은 길이·순서까지 본다', () => {
  assert.equal(sameFilter(f(), f()), true);
  assert.equal(sameFilter(f(), f({ league: 'LPL' })), false);
  assert.equal(sameFilter(f(), f({ season: 2025 })), false);
  assert.equal(sameFilter(f(), f({ sort: 2 })), false);
  assert.equal(sameFilter(f(), f({ teams: ['T1'] })), false);
  assert.equal(sameFilter(f({ teams: ['T1'] }), f({ teams: ['T1', 'GEN'] })), false);
  assert.equal(sameFilter(f(), f({ teams: ['GEN', 'T1'] })), false);
  assert.equal(sameFilter(f(), f({ teams: ['T1', 'X'] })), false);
  assert.equal(sameFilter(f({ teams: [] }), f({ teams: [] })), true);
});

test('저장값: 리그 이름→코드, "전체"→ALL, 모르는 이름→ALL', () => {
  const p = (league: unknown) => parseSavedFilter(JSON.stringify({ league, season: '2025', teams: ['T1'], sortOrder: 2 }), opts);
  assert.deepEqual(p('LCK 정규'), { league: 'LCK', teams: ['T1'], season: 2025, sort: 2 });
  assert.equal(p('전체')?.league, ALL_LEAGUES);
  assert.equal(p('없는리그')?.league, ALL_LEAGUES);
  assert.equal(p(undefined)?.league, ALL_LEAGUES);
  assert.equal(parseSavedFilter('null', opts), null);
  assert.equal(parseSavedFilter('"str"', opts), null);
  assert.equal(parseSavedFilter('', opts), null);
  assert.equal(parseSavedFilter(null, opts), null);
});
