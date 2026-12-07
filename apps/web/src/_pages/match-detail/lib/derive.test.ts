import test from 'node:test';
import assert from 'node:assert/strict';

import type { MatchGame } from 'warding-api';

import { dragonAsset, formatGold, initialSet, isCompletedStatus, setLabel, shortDate, stageOf } from './derive';

const g = (gameOrder: number, status: MatchGame['status']): MatchGame => ({
  gameId: String(gameOrder),
  gameOrder,
  status,
  vodUrl: null,
  winnerTeamCode: null,
  recordGameId: null,
});

test('기본 세트: 요청 → LIVE → 최신 ENDED → 첫 세트', () => {
  assert.equal(initialSet([g(1, 'ENDED'), g(2, 'LIVE')], null), 2);
  assert.equal(initialSet([g(1, 'ENDED'), g(2, 'ENDED'), g(3, 'SCHEDULED')], null), 2);
  assert.equal(initialSet([g(1, 'SCHEDULED')], null), 1);
  assert.equal(initialSet([g(1, 'ENDED'), g(2, 'LIVE')], 1), 1);
  assert.equal(initialSet([g(1, 'ENDED')], 5), 1);
  assert.equal(initialSet([], 3), 3);
  assert.equal(initialSet([], null), 1);
});

test('종료 판정·날짜·스테이지·골드', () => {
  assert.equal(isCompletedStatus('completed'), true);
  assert.equal(isCompletedStatus('upcoming'), false);
  assert.equal(shortDate('2026-09-13'), '26.09.13');
  assert.equal(shortDate(null), '');
  assert.equal(stageOf('결승 | GEN vs HLE'), '결승');
  assert.equal(formatGold(999), '999');
  assert.equal(formatGold(72611), '72.6k');
});

test('드래곤 에셋: 영어·한국어·미상', () => {
  assert.match(dragonAsset('chemtech'), /chemtech/);
  assert.match(dragonAsset('바다'), /ocean/);
  assert.match(dragonAsset(null), /cloud/);
});

test('세트 라벨', () => {
  const m = { matchStatus: 'live', teamA: { teamCode: 'GEN' }, teamB: { teamCode: 'HLE' } } as never;
  assert.equal(setLabel(m, g(2, 'LIVE'), 2), 'SET 2 진행중');
  assert.equal(setLabel(m, { ...g(1, 'ENDED'), winnerTeamCode: 'HLE' }, 1), 'SET 1 HLE 승');
  assert.equal(setLabel(m, g(3, 'SCHEDULED'), 3), null);
});

test('세트 라벨은 호출부가 넘긴 문구를 쓴다', () => {
  const m = { matchStatus: 'live', teamA: { teamCode: 'GEN' }, teamB: { teamCode: 'HLE' } } as never;
  const en = { inProgress: (n: number) => `SET ${n} In Progress`, winner: (n: number, c: string) => `SET ${n} ${c} Win` };
  assert.equal(setLabel(m, g(2, 'LIVE'), 2, en), 'SET 2 In Progress');
  assert.equal(setLabel(m, { ...g(1, 'ENDED'), winnerTeamCode: 'HLE' }, 1, en), 'SET 1 HLE Win');
});
