import test from 'node:test';
import assert from 'node:assert/strict';

import { daysUntil, tierCrest } from './format';
import { liveSeconds } from './live';

test('Dart player_solo_account_tier_test — 아는 티어는 문장 키와 약어 표기로 나눈다', () => {
  assert.deepEqual(tierCrest('Master 1,213LP'), { asset: 'master', label: 'M 1,213LP' });
  assert.deepEqual(tierCrest('Diamond 2 75LP'), { asset: 'diamond', label: 'D 2 75LP' });
  assert.deepEqual(tierCrest('GM 1,779LP'), { asset: 'grandmaster', label: 'GM 1,779LP' });
  assert.deepEqual(tierCrest('Ch 1,204LP'), { asset: 'challenger', label: 'C 1,204LP' });
});

test('Dart player_solo_account_tier_test — 모르는 티어·빈 값은 null', () => {
  assert.equal(tierCrest('Unranked'), null);
  assert.equal(tierCrest(null), null);
});

test('Dart player_viewmodel_test — D-day 는 달력 날짜로 센다(KST 오프셋)', () => {
  const kst = (s: string) => new Date(`${s}+09:00`);
  const now = kst('2026-10-25T23:50:00');
  assert.equal(daysUntil(kst('2026-10-26T00:10:00'), now, 540), 1);
  assert.equal(daysUntil(kst('2026-10-25T22:00:00'), now, 540), 0);
  assert.equal(daysUntil(kst('2026-10-24T22:00:00'), now, 540), null);
});

test('Dart liveAsHome 와 같은 경과 — 시작 시각이 없으면 0, 있으면 지금과의 차', () => {
  const now = new Date('2026-12-07T12:00:00Z');
  assert.equal(liveSeconds(null, 0, now), 0);
  assert.equal(liveSeconds(new Date('2026-12-07T11:40:00Z'), 0, now), 1200);
  assert.equal(liveSeconds(new Date('2026-12-07T12:00:05Z'), 0, now), 0);
});
