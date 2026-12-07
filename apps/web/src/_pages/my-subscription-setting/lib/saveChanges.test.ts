import assert from 'node:assert/strict';
import test from 'node:test';

import { saveChanges, type Change, type SaveKind } from './saveChanges';

const change = (id: number): Change<{ id: number; v: number }> => ({
  before: { id, v: 0 },
  after: { id, v: 1 },
});

function run(teamKinds: Record<number, SaveKind>, playerKinds: Record<number, SaveKind>, teams = [1, 2], players = [10, 11]) {
  const calls: string[] = [];
  const settled: string[] = [];
  const p = saveChanges({
    teamChanges: teams.map(change),
    playerChanges: players.map(change),
    saveTeam: async (a) => {
      calls.push(`team:${a.id}`);
      return { kind: teamKinds[a.id] ?? 'ok' };
    },
    savePlayer: async (a) => {
      calls.push(`player:${a.id}`);
      return { kind: playerKinds[a.id] ?? 'ok' };
    },
    onTeam: (c, saved) => settled.push(`team:${c.after.id}:${saved}`),
    onPlayer: (c, saved) => settled.push(`player:${c.after.id}:${saved}`),
  });
  return { p, calls, settled };
}

test('전부 성공하면 팀 → 선수 순서로 차례로 저장하고 실패 표시가 없다', async () => {
  const { p, calls, settled } = run({}, {});
  assert.deepEqual(await p, { teamFailed: false, playerFailed: false, unauthorized: false });
  assert.deepEqual(calls, ['team:1', 'team:2', 'player:10', 'player:11']);
  assert.deepEqual(settled, ['team:1:true', 'team:2:true', 'player:10:true', 'player:11:true']);
});

test('실패한 항목만 되돌리고 나머지는 계속 저장한다', async () => {
  const { p, calls, settled } = run({ 1: 'failed' }, { 11: 'failed' });
  assert.deepEqual(await p, { teamFailed: true, playerFailed: true, unauthorized: false });
  assert.equal(calls.length, 4);
  assert.deepEqual(settled, ['team:1:false', 'team:2:true', 'player:10:true', 'player:11:false']);
});

test('팀만 실패하면 playerFailed 는 false', async () => {
  const { p } = run({ 2: 'failed' }, {});
  assert.deepEqual(await p, { teamFailed: true, playerFailed: false, unauthorized: false });
});

test('401 이 하나라도 있으면 unauthorized 이고 실패로도 센다', async () => {
  const { p, settled } = run({}, { 10: 'unauthorized' });
  assert.deepEqual(await p, { teamFailed: false, playerFailed: true, unauthorized: true });
  assert.ok(settled.includes('player:10:false'));
});

test('바뀐 것이 없으면 호출하지 않는다', async () => {
  const { p, calls } = run({}, {}, [], []);
  assert.deepEqual(await p, { teamFailed: false, playerFailed: false, unauthorized: false });
  assert.deepEqual(calls, []);
});
