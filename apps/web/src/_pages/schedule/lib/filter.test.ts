import test from 'node:test';
import assert from 'node:assert/strict';

import {
  alignSeason,
  filterFromSearch,
  filterQuery,
  hasFilterParams,
  parseSavedFilter,
  sameFilter,
  serializeFilter,
} from './filter';

const leagues = [
  { code: 'ALL', name: '전체' },
  { code: 'LCK', name: 'LCK' },
  { code: 'WORLDS', name: 'WORLDS' },
];
const opts = { leagues, seasonYears: [2025, 2026], thisYear: 2026 };

test('쿼리가 없으면 기본값: 전체·최근 시즌·오래된 순', () => {
  const f = filterFromSearch({}, opts);
  assert.deepEqual(f, { league: 'ALL', teams: [], season: 2026, sort: 1 });
  assert.equal(hasFilterParams({}), false);
  assert.equal(hasFilterParams({ sort: '1' }), true);
});

test('모르는 리그·시즌·정렬은 기본값으로 되돌린다', () => {
  const f = filterFromSearch({ league: 'NOPE', season: '1999', sort: '9' }, opts);
  assert.deepEqual(f, { league: 'ALL', teams: [], season: 2026, sort: 1 });
});

test('팀은 전체 리그에서는 버리고, 리그를 고르면 중복 없이 받는다', () => {
  assert.deepEqual(filterFromSearch({ league: 'ALL', team: ['T1'] }, opts).teams, []);
  assert.deepEqual(filterFromSearch({ league: 'LCK', team: ['T1', 'T1', 'GEN'] }, opts).teams, ['T1', 'GEN']);
  assert.deepEqual(filterFromSearch({ league: 'LCK', team: 'T1' }, opts).teams, ['T1']);
});

test('쿼리 왕복', () => {
  const f = filterFromSearch(
    { league: 'LCK', season: '2025', sort: '0', team: ['T1', 'Hanwha Life Esports'] },
    opts,
  );
  const q = new URLSearchParams(filterQuery(f));
  const back = filterFromSearch(
    { league: q.get('league')!, season: q.get('season')!, sort: q.get('sort')!, team: q.getAll('team') },
    opts,
  );
  assert.ok(sameFilter(f, back));
});

test('네이티브 저장 형식을 읽는다: 리그는 이름, 전체는 "전체", 팀의 "전체" 는 팀이 아니다', () => {
  const saved = JSON.stringify({ season: '2025', league: 'LCK', teams: ['전체', 'T1'], sortOrder: 2 });
  assert.deepEqual(parseSavedFilter(saved, opts), { league: 'LCK', teams: ['T1'], season: 2025, sort: 2 });
  const all = JSON.stringify({ season: '2026', league: '전체', teams: ['전체'], sortOrder: 1 });
  assert.deepEqual(parseSavedFilter(all, opts), { league: 'ALL', teams: [], season: 2026, sort: 1 });
});

test('깨진 저장값은 무시한다', () => {
  assert.equal(parseSavedFilter('{oops', opts), null);
  assert.equal(parseSavedFilter(null, opts), null);
  assert.equal(parseSavedFilter('', opts), null);
});

test('저장 형식은 네이티브와 같다', () => {
  const s = JSON.parse(serializeFilter({ league: 'ALL', teams: [], season: 2026, sort: 1 }, leagues));
  assert.deepEqual(s, { season: '2026', league: '전체', teams: [], sortOrder: 1 });
  const t = JSON.parse(serializeFilter({ league: 'LCK', teams: ['T1'], season: 2025, sort: 0 }, leagues));
  assert.deepEqual(t, { season: '2025', league: 'LCK', teams: ['T1'], sortOrder: 0 });
});

test('alignSeason: 시즌은 보는 달의 연도를 따르고, 그 연도 시즌이 없으면 그대로다', () => {
  const f = { league: 'ALL', teams: [], season: 2027, sort: 1 as const };
  assert.equal(alignSeason(f, '2026-12', [2025, 2026, 2027]).season, 2026);
  assert.equal(alignSeason(f, '2027-01', [2025, 2026, 2027]), f);
  assert.equal(alignSeason(f, '2028-01', [2025, 2026, 2027]), f);
});
