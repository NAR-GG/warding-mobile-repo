// 순위표 매퍼 회귀 테스트 — fixture 는 실제 응답(`GET /api/standings`, 2026-11-24).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

import { hasBracket } from './types';
import { toStandingsResult } from './mappers';

const here = dirname(fileURLToPath(import.meta.url));
const load = (name: string) => JSON.parse(readFileSync(join(here, 'fixtures', name), 'utf8'));

test('리그 표: 그룹과 행을 옮긴다', () => {
  const r = toStandingsResult(load('lck.json'));
  assert.equal(r.league, 'LCK');
  assert.equal(r.supported, true);
  assert.deepEqual(
    r.groups.map((g) => g.name),
    ['LEGEND', 'RISE'],
  );
  const first = r.groups[0]!.rows[0]!;
  assert.equal(first.rank, 1);
  assert.equal(typeof first.teamCode, 'string');
  assert.equal(typeof first.setDiff, 'number');
  assert.equal(hasBracket(r), false);
});

test('대진: 스위스 전적과 토너먼트 라운드를 옮긴다', () => {
  const r = toStandingsResult(load('worlds.json'));
  assert.equal(hasBracket(r), true);
  const swiss = r.bracket!.swiss;
  assert.equal(swiss[0]!.record, '3-0');
  assert.equal(swiss[0]!.advanced, true);
  assert.ok(swiss[0]!.teamImages[swiss[0]!.teamCodes[0]!]);
  const round = r.bracket!.rounds[0]!;
  assert.equal(round.name, '8강');
  const m = round.matches[0]!;
  assert.equal(m.status, 'done');
  assert.equal(typeof m.matchId, 'string');
  assert.ok(m.scheduledTime instanceof Date);
  assert.equal(typeof m.teamA.gameWins, 'number');
});

test('객체가 아니면 던진다', () => {
  assert.throws(() => toStandingsResult([]));
});
