// derive.ts 의 정규식 앵커·팀 매칭·라벨·드래곤 속성 분기를 고정한다.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { MatchChampionPick, MatchGame, ScheduleMatch } from 'warding-api';

import { dragonAsset, formatGold, setLabel, shortDate, sideTeams, stageOf } from './derive';

const team = (teamCode: string, teamName = teamCode) => ({ teamCode, teamName, score: 0 });
const match = (o: Record<string, unknown> = {}) =>
  ({ matchStatus: '', teamA: team('GEN', 'Gen.G'), teamB: team('HLE', 'Hanwha'), ...o }) as unknown as ScheduleMatch;
const pick = (code: string | null, name = '') => ({ blueTeam: { teamCode: code, teamName: name } }) as unknown as MatchChampionPick;
const game = (status: string, winnerTeamCode: string | null = null) => ({ status, winnerTeamCode, gameOrder: 1 }) as unknown as MatchGame;

test('shortDate: 앞뒤에 뭔가 붙거나 형식이 다르면 빈 문자열', () => {
  assert.equal(shortDate('2026-09-13'), '26.09.13');
  assert.equal(shortDate('x2026-09-13'), '');
  assert.equal(shortDate('2026-09-13T00:00'), '');
  assert.equal(shortDate('2026-9-13'), '');
  assert.equal(shortDate(null), '');
});

test('stageOf: | 가 없으면 전체, 맨 앞이면 빈 문자열, 앞뒤 공백 제거', () => {
  assert.equal(stageOf('결승 | GEN vs HLE'), '결승');
  assert.equal(stageOf('  플레이오프  '), '플레이오프');
  assert.equal(stageOf('| 뒤만'), '');
  assert.equal(stageOf(''), '');
});

test('sideTeams: pick 이 없으면 A=블루, 코드가 B 와 같으면 뒤집는다(대소문자 무시)', () => {
  const m = match();
  assert.equal(sideTeams(m, null).blue.teamCode, 'GEN');
  assert.equal(sideTeams(m, pick('GEN')).blue.teamCode, 'GEN');
  assert.equal(sideTeams(m, pick('hle')).blue.teamCode, 'HLE');
  assert.equal(sideTeams(m, pick('hle')).red.teamCode, 'GEN');
});

test('sideTeams: 코드가 없을 때만 팀명으로 맞추고, 코드가 있으면 팀명은 안 본다', () => {
  const m = match();
  assert.equal(sideTeams(m, pick(null, 'hanwha')).blue.teamCode, 'HLE');
  assert.equal(sideTeams(m, pick(null, 'Gen.G')).blue.teamCode, 'GEN');
  assert.equal(sideTeams(m, pick(null, '')).blue.teamCode, 'GEN'); // 빈 팀명은 같다고 보지 않는다
  assert.equal(sideTeams(m, pick('GEN', 'Hanwha')).blue.teamCode, 'GEN'); // 코드가 A 와 같으면 팀명이 B 여도 안 뒤집힌다
  assert.equal(sideTeams(match({ teamB: team('', '') }), pick('', '')).blue.teamCode, 'GEN'); // 둘 다 빈 값
  assert.equal(sideTeams(match({ teamB: team('HLE', '') }), pick(null, '')).blue.teamCode, 'GEN');
});

test('setLabel: LIVE 는 서버 문구("진행"·"SET" 포함)를 그대로, 아니면 번역 문구', () => {
  const text = { inProgress: (n: number) => `IP${n}`, winner: (n: number, w: string) => `W${n}${w}` };
  const live = game('LIVE');
  assert.equal(setLabel(match({ matchStatus: '3세트 진행중' }), live, 3, text), '3세트 진행중');
  assert.equal(setLabel(match({ matchStatus: 'set 2 live' }), live, 2, text), 'set 2 live');
  assert.equal(setLabel(match({ matchStatus: '경기중' }), live, 2, text), 'IP2');
  assert.equal(setLabel(match({ matchStatus: '' }), live, 1, text), 'IP1');
});

test('setLabel: 끝난 세트는 승자가 두 팀 중 하나일 때만, 그 밖은 null', () => {
  const text = { inProgress: () => '', winner: (n: number, w: string) => `W${n}${w}` };
  assert.equal(setLabel(match(), game('ENDED', 'GEN'), 1, text), 'W1GEN');
  assert.equal(setLabel(match(), game('ENDED', 'HLE'), 2, text), 'W2HLE');
  assert.equal(setLabel(match(), game('ENDED', 'T1'), 1, text), null);
  assert.equal(setLabel(match(), game('ENDED', null), 1, text), null);
  assert.equal(setLabel(match(), game('SCHEDULED'), 1, text), null);
  assert.equal(setLabel(match(), undefined, 1, text), null);
});

test('setLabel: 기본 문구(한국어)', () => {
  assert.equal(setLabel(match(), game('LIVE'), 2), 'SET 2 진행중');
  assert.equal(setLabel(match(), game('ENDED', 'GEN'), 2), 'SET 2 GEN 승');
});

test('dragonAsset: 한국어·영어 이름 각각, 모르면 cloud, 공백·대소문자 무시', () => {
  const f = (s: string | null) => dragonAsset(s).replace('/images/objectives/', '').replace('-dragon.png', '');
  for (const [i, o] of [
    ['바람', 'cloud'], ['Cloud', 'cloud'], ['바다', 'ocean'], ['OCEAN', 'ocean'],
    ['대지', 'mountain'], ['산', 'mountain'], ['Mountain', 'mountain'],
    ['화염', 'infernal'], ['불', 'infernal'], ['Infernal', 'infernal'],
    ['마법공학', 'hextech'], ['Hextech', 'hextech'],
    ['화학공학', 'chemtech'], ['Chemtech', 'chemtech'],
    ['장로', 'elder'], ['Elder', 'elder'],
    ['???', 'cloud'], ['', 'cloud'], ['  ocean  ', 'ocean'],
  ] as const) assert.equal(f(i), o, i);
  assert.equal(f(null), 'cloud');
});

test('formatGold: 1000 미만은 그대로, 1000 부터 k 표기(소수 한 자리)', () => {
  assert.equal(formatGold(999), '999');
  assert.equal(formatGold(1000), '1.0k');
  assert.equal(formatGold(78600), '78.6k');
  assert.equal(formatGold(0), '0');
});
