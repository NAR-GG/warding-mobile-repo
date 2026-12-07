import test from 'node:test';
import assert from 'node:assert/strict';

import { alarmLeagueCodes, FALLBACK_ALARM_LEAGUES, isAlarmLeague } from './alarm';

test('폴백 리그는 6개다', () => {
  assert.deepEqual([...FALLBACK_ALARM_LEAGUES].sort(), ['ASIAN_GAMES', 'DEMACIA_CUP', 'EWC', 'KESPA', 'LCK', 'MSI']);
});

test('alarm 이 전부 null 이면 폴백을 쓴다', () => {
  const r = alarmLeagueCodes([
    { code: 'LCK', alarm: null },
    { code: 'LPL', alarm: null },
  ]);
  assert.equal(r, FALLBACK_ALARM_LEAGUES);
});

test('빈 목록도 폴백', () => {
  assert.equal(alarmLeagueCodes([]), FALLBACK_ALARM_LEAGUES);
});

test('alarm 이 하나라도 있으면 true 인 리그만 서버 값을 믿는다', () => {
  const r = alarmLeagueCodes([
    { code: 'LCK', alarm: false },
    { code: 'LPL', alarm: true },
    { code: 'LEC', alarm: null },
  ]);
  assert.deepEqual([...r], ['LPL']);
});

test('전부 false 면 빈 집합(폴백으로 가지 않는다)', () => {
  const r = alarmLeagueCodes([{ code: 'LCK', alarm: false }]);
  assert.equal(r.size, 0);
  assert.notEqual(r, FALLBACK_ALARM_LEAGUES);
});

test('leagueInfo 첫 단어로 판정한다', () => {
  const codes = new Set(['LCK']);
  assert.equal(isAlarmLeague('LCK 2026 Split 1', codes), true);
  assert.equal(isAlarmLeague('lck 2026', codes), true);
  assert.equal(isAlarmLeague('  LCK', codes), true);
  assert.equal(isAlarmLeague('LCK', codes), true);
});

test('첫 단어가 아니거나 접두만 같으면 false', () => {
  const codes = new Set(['LCK']);
  assert.equal(isAlarmLeague('2026 LCK', codes), false);
  assert.equal(isAlarmLeague('LCKX 2026', codes), false);
  assert.equal(isAlarmLeague('', codes), false);
  assert.equal(isAlarmLeague('   ', codes), false);
});
