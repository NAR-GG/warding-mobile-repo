// filter.ts 의 저장값 직렬화·파싱 경계(뮤테이션에서 살아남은 분기).
import assert from 'node:assert/strict';
import test from 'node:test';

import { ALL_LEAGUES, filterFromSearch, parseSavedFilter, serializeFilter } from './filter';

const leagues = [{ code: 'LCK', name: 'LCK 정규' }, { code: 'LPL', name: 'LPL' }];
const opts = { leagues, seasonYears: [2025, 2026], thisYear: 2026 };

test('serializeFilter: 전체→"전체", 코드→이름, 이름을 모르면 코드 그대로', () => {
  const s = (league: string) => JSON.parse(serializeFilter({ league, teams: ['T1'], season: 2026, sort: 2 }, leagues));
  assert.deepEqual(s(ALL_LEAGUES), { season: '2026', league: '전체', teams: ['T1'], sortOrder: 2 });
  assert.equal(s('LCK').league, 'LCK 정규');
  assert.equal(s('XXX').league, 'XXX');
});

test('serialize → parse 왕복', () => {
  const f = { league: 'LCK', teams: ['T1', 'GEN'], season: 2025, sort: 0 as const };
  assert.deepEqual(parseSavedFilter(serializeFilter(f, leagues), opts), f);
});

test('parseSavedFilter: 깨진 JSON·빈 문자열·원시값은 null, "전체" 가 아닌 모르는 리그는 전체로', () => {
  assert.equal(parseSavedFilter('{broken', opts), null);
  assert.equal(parseSavedFilter('', opts), null);
  assert.equal(parseSavedFilter('12', opts), null);
  assert.equal(parseSavedFilter('{}', opts)?.league, ALL_LEAGUES);
  assert.equal(parseSavedFilter('{"league":"전체","teams":["T1"]}', opts)?.teams.length, 0);
  assert.equal(parseSavedFilter('{"league":"LPL","teams":["T1"]}', opts)?.league, 'LPL');
});

test('filterFromSearch: team 파라미터가 없으면 빈 팀, 있으면 그대로(문자열은 한 개짜리 배열)', () => {
  assert.deepEqual(filterFromSearch({ league: 'LPL' }, opts).teams, []);
  assert.deepEqual(filterFromSearch({ league: 'LPL', team: 'T1' }, opts).teams, ['T1']);
});

test('시즌: 정수 + 목록에 있는 값만(비정수·목록 밖은 최근 시즌)', () => {
  const sea = (v: string) => filterFromSearch({ season: v }, opts).season;
  assert.equal(sea('2025'), 2025);
  assert.equal(sea('2025.5'), 2026);
  assert.equal(sea('2030'), 2026);
  assert.equal(filterFromSearch({ season: '2026' }, { ...opts, seasonYears: [] }).season, 2026);
  assert.equal(filterFromSearch({ season: '2025' }, { ...opts, seasonYears: [] }).season, 2026);
});
