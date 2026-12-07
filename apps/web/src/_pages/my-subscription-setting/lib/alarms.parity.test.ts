import test from 'node:test';
import assert from 'node:assert/strict';

import type { PlayerSubscription, TeamSubscription } from 'warding-api';

import { changedBy, mergeUnsaved, playerAlarmOf, teamAlarmOf } from './alarms';

const team = (id: number, over: Partial<TeamSubscription> = {}): TeamSubscription => ({
  teamId: id,
  teamCode: `T${id}`,
  teamName: `team${id}`,
  teamImageUrl: '',
  favoriteTeam: false,
  subscribed: true,
  setStartEnabled: true,
  setEndEnabled: true,
  liveEventEnabled: true,
  killEnabled: true,
  baronEnabled: true,
  dragonEnabled: true,
  towerEnabled: true,
  inhibitorEnabled: true,
  ...over,
});

const player = (id: number, over: Partial<PlayerSubscription> = {}): PlayerSubscription => ({
  playerId: id,
  playerName: `p${id}`,
  playerImageUrl: '',
  role: 'top',
  teamId: 0,
  teamCode: '',
  teamName: '',
  teamImageUrl: '',
  subscribed: true,
  startEnabled: true,
  endEnabled: true,
  ...over,
});

const teamId = (t: TeamSubscription) => t.teamId;
const playerId = (p: PlayerSubscription) => p.playerId;
const dirtyTeams = (saved: TeamSubscription[], cur: TeamSubscription[]) =>
  changedBy(saved, cur, teamId, teamAlarmOf);
const dirtyPlayers = (saved: PlayerSubscription[], cur: PlayerSubscription[]) =>
  changedBy(saved, cur, playerId, playerAlarmOf);

const reloadTeams = (saved: TeamSubscription[], cur: TeamSubscription[], server: TeamSubscription[]) =>
  mergeUnsaved(server, dirtyTeams(saved, cur).map((c) => c.after), teamId);
const reloadPlayers = (saved: PlayerSubscription[], cur: PlayerSubscription[], server: PlayerSubscription[]) =>
  mergeUnsaved(server, dirtyPlayers(saved, cur).map((c) => c.after), playerId);

const TEAM_FLAGS = [
  'setStartEnabled',
  'setEndEnabled',
  'liveEventEnabled',
  'killEnabled',
  'baronEnabled',
  'dragonEnabled',
  'towerEnabled',
  'inhibitorEnabled',
] as const;

test('팀 PUT 본문: 알림 필드 8개만 전부 싣는다 (Dart updateTeamNotification 인자)', () => {
  const body = teamAlarmOf(team(1, { killEnabled: false }));
  assert.deepEqual(Object.keys(body).sort(), [...TEAM_FLAGS].sort());
  assert.equal(body.killEnabled, false);
  assert.equal(body.setStartEnabled, true);
});

test('선수 PUT 본문: 시작·종료 둘만 싣는다', () => {
  assert.deepEqual(playerAlarmOf(player(1, { endEnabled: false })), {
    startEnabled: true,
    endEnabled: false,
  });
});

test('팀: 알림 필드 하나만 바뀌어도 그 팀만 dirty 이고 다른 팀은 건드리지 않는다', () => {
  const saved = [team(1), team(2)];
  for (const flag of TEAM_FLAGS) {
    const cur = [saved[0]!, { ...saved[1]!, [flag]: false }];
    const ch = dirtyTeams(saved, cur);
    assert.deepEqual(ch.map((c) => c.after.teamId), [2], flag);
    assert.equal(ch[0]?.before[flag], true, flag);
    assert.equal(ch[0]?.after[flag], false, flag);
  }
});

test('선수: 시작·종료 각각 dirty 이고 다른 선수는 건드리지 않는다', () => {
  const saved = [player(1), player(2)];
  for (const flag of ['startEnabled', 'endEnabled'] as const) {
    const cur = [saved[0]!, { ...saved[1]!, [flag]: false }];
    assert.deepEqual(dirtyPlayers(saved, cur).map((c) => c.after.playerId), [2], flag);
  }
});

test('원래 값으로 되돌리면 dirty 가 내려간다', () => {
  const saved = [team(1)];
  const edited = [{ ...saved[0]!, towerEnabled: false }];
  assert.equal(dirtyTeams(saved, edited).length, 1);
  assert.equal(dirtyTeams(saved, [{ ...edited[0]!, towerEnabled: true }]).length, 0);
});

test('기준선에 없는 항목은 바뀐 것으로 보지 않는다', () => {
  assert.equal(dirtyTeams([team(1)], [team(1), team(9, { killEnabled: false })]).length, 0);
  assert.equal(dirtyPlayers([player(1)], [player(1), player(9, { startEnabled: false })]).length, 0);
});

test('성공분만 기준선을 옮기면 재시도 때 실패분만 남는다 (save 부분 실패)', () => {
  const saved = [team(1), team(2)];
  const cur = [
    { ...saved[0]!, killEnabled: false },
    { ...saved[1]!, baronEnabled: false },
  ];
  const first = dirtyTeams(saved, cur);
  assert.deepEqual(first.map((c) => c.after.teamId), [1, 2]);
  const movedSaved = saved.map((t) => (t.teamId === 1 ? cur[0]! : t));
  const rolledBack = cur.map((t) => (t.teamId === 2 ? first[1]!.before : t));
  assert.equal(dirtyTeams(movedSaved, rolledBack).length, 0);
  assert.deepEqual(dirtyTeams(movedSaved, cur).map((c) => c.after.teamId), [2]);
});

test('keepUnsaved: 저장 전 토글은 지키고 새로 생긴 팀은 서버 값으로 넣는다', () => {
  const saved = [team(1), team(2)];
  const cur = [{ ...saved[0]!, killEnabled: false }, saved[1]!];
  const server = [team(1), team(2), team(3)];
  const merged = reloadTeams(saved, cur, server);
  assert.deepEqual(merged.map((t) => t.teamId), [1, 2, 3]);
  assert.equal(merged[0]?.killEnabled, false);
  assert.equal(merged[2]?.killEnabled, true);
  assert.equal(dirtyTeams(server, merged).length, 1);
});

test('keepUnsaved: 변경이 없으면 서버 값으로 덮는다', () => {
  const saved = [team(1)];
  const server = [team(1, { killEnabled: false })];
  assert.equal(reloadTeams(saved, [...saved], server)[0]?.killEnabled, false);
});

test('keepUnsaved: 서버에서 빠진 팀은 편집분이 있어도 사라진다', () => {
  const saved = [team(1), team(2)];
  const cur = [{ ...saved[0]!, killEnabled: false }, saved[1]!];
  assert.deepEqual(reloadTeams(saved, cur, [team(2)]).map((t) => t.teamId), [2]);
});

test('keepUnsaved: 서버가 같은 값으로 바뀌어 있으면 더 이상 dirty 가 아니다', () => {
  const saved = [player(1)];
  const cur = [{ ...saved[0]!, startEnabled: false }];
  const server = [player(1, { startEnabled: false })];
  assert.equal(dirtyPlayers(server, reloadPlayers(saved, cur, server)).length, 0);
});

test('차이: 건드리지 않은 항목은 서버의 새 값을 따라간다 (Dart 는 dirty 면 현재 목록 전체를 유지)', () => {
  const saved = [team(1), team(2)];
  const cur = [{ ...saved[0]!, killEnabled: false }, saved[1]!];
  const server = [team(1), team(2, { dragonEnabled: false })];
  const merged = reloadTeams(saved, cur, server);
  assert.equal(merged[0]?.killEnabled, false);
  assert.equal(merged[1]?.dragonEnabled, false);
});
