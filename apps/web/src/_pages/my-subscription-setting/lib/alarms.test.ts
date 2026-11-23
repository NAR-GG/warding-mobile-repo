import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { toPlayerSubscriptions, toTeamSubscriptions } from 'warding-api';

import {
  changedBy,
  decodeStash,
  encodeStash,
  mergeUnsaved,
  playerAlarmOf,
  STASH_TTL_MS,
  teamAlarmOf,
} from './alarms';

const fixture = (n: string): unknown =>
  JSON.parse(
    readFileSync(
      new URL(`../../../../../../packages/api/src/subscription/fixtures/${n}.json`, import.meta.url),
      'utf8',
    ),
  );

const teams = toTeamSubscriptions(fixture('available-teams'));
const players = toPlayerSubscriptions(fixture('player-subscriptions'));

test('알림 필드가 같으면 바뀐 것이 없다', () => {
  assert.deepEqual(changedBy(teams, [...teams], (t) => t.teamId, teamAlarmOf), []);
});

test('알림 필드만 비교한다 — 표시 필드 변경은 dirty 가 아니다', () => {
  const cur = teams.map((t, i) => (i === 0 ? { ...t, teamName: '다른 이름' } : t));
  assert.equal(changedBy(teams, cur, (t) => t.teamId, teamAlarmOf).length, 0);
});

test('토글한 팀만 바뀐 것으로 나온다', () => {
  const cur = teams.map((t, i) => (i === 1 ? { ...t, liveEventEnabled: !t.liveEventEnabled } : t));
  const ch = changedBy(teams, cur, (t) => t.teamId, teamAlarmOf);
  assert.equal(ch.length, 1);
  assert.equal(ch[0]?.after.teamId, teams[1]?.teamId);
});

test('선수: 시작 알림만 바꿔도 바뀐 것이다', () => {
  const cur = players.map((p) => ({ ...p, startEnabled: !p.startEnabled }));
  assert.equal(changedBy(players, cur, (p) => p.playerId, playerAlarmOf).length, 1);
});

test('mergeUnsaved: 서버에 남은 항목만, pending 값 우선, 서버 순서', () => {
  const edited = { ...teams[2]!, killEnabled: false };
  const gone = { ...teams[0]!, killEnabled: false };
  const fetched = teams.slice(1, 4);
  const merged = mergeUnsaved(fetched, [edited, gone], (t) => t.teamId);
  assert.deepEqual(merged.map((t) => t.teamId), fetched.map((t) => t.teamId));
  assert.equal(merged.find((t) => t.teamId === edited.teamId)?.killEnabled, false);
  assert.equal(merged.some((t) => t.teamId === gone.teamId), false);
});

test('stash: 왕복·만료·깨진 입력', () => {
  const raw = encodeStash({ teams, players }, 1000);
  assert.equal(decodeStash(raw, 2000)?.teams.length, teams.length);
  assert.equal(decodeStash(raw, 1000 + STASH_TTL_MS + 1), null);
  assert.equal(decodeStash(raw, 500), null);
  assert.equal(decodeStash('{', 2000), null);
  assert.equal(decodeStash(null, 2000), null);
  assert.equal(decodeStash('{"at":1,"teams":1,"players":[]}', 2000), null);
});
