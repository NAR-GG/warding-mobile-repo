// 순위표 매퍼 기본값·경계 테스트 — 뮤테이션 테스트에서 살아남은 분기를 고정한다.
import assert from 'node:assert/strict';
import test from 'node:test';

import { toStandingRow, toStandingsResult } from './mappers';

test('toStandingsResult: 객체가 아니면 던진다', () => {
  assert.throws(() => toStandingsResult(null), /standings/);
  assert.throws(() => toStandingsResult([]), TypeError);
});

test('toStandingsResult: 빈 객체는 미지원·빈 목록·bracket=null', () => {
  assert.deepEqual(toStandingsResult({}), {
    league: '',
    supported: false,
    reason: null,
    scopeLabel: '',
    groups: [],
    bracket: null,
  });
});

test('toStandingRow: 기본값과 값 매핑', () => {
  assert.deepEqual(toStandingRow({}), { rank: 0, teamCode: '', teamName: '', imageUrl: null, wins: 0, losses: 0, setDiff: 0 });
  assert.deepEqual(toStandingRow({ rank: 1, teamCode: 'T1', teamName: 't', imageUrl: 'u', wins: 5, losses: 2, setDiff: -3 }), {
    rank: 1, teamCode: 'T1', teamName: 't', imageUrl: 'u', wins: 5, losses: 2, setDiff: -3,
  });
});

test('그룹: 이름·행 매핑, 빈 그룹은 기본값', () => {
  const r = toStandingsResult({ league: 'LCK', supported: true, reason: 'x', scopeLabel: 'S', groups: [{}, { name: 'A', rows: [{ rank: 1 }] }] });
  assert.equal(r.league, 'LCK');
  assert.equal(r.supported, true);
  assert.equal(r.reason, 'x');
  assert.equal(r.scopeLabel, 'S');
  assert.deepEqual(r.groups[0], { name: '', rows: [] });
  assert.equal(r.groups[1]?.name, 'A');
  assert.equal(r.groups[1]?.rows[0]?.rank, 1);
});

test('브래킷: 빈 객체는 빈 swiss·rounds', () => {
  assert.deepEqual(toStandingsResult({ bracket: {} }).bracket, { swiss: [], rounds: [] });
});

test('스위스 행: 기본값, teamCodes 는 문자열만, teamImages 는 코드·이미지가 모두 문자열일 때만', () => {
  const b = toStandingsResult({
    bracket: {
      swiss: [
        {},
        {
          record: '3-0',
          teamCodes: ['A', 1, null, 'B'],
          teams: [
            { teamCode: 'A', imageUrl: 'ua' },
            { teamCode: 'B' },
            { imageUrl: 'x' },
            { teamCode: 3, imageUrl: 'y' },
            { teamCode: 'C', imageUrl: 5 },
          ],
          advanced: true,
          status: 'done',
        },
      ],
    },
  }).bracket;
  assert.deepEqual(b?.swiss[0], { record: '', teamCodes: [], teamImages: {}, advanced: false, status: null });
  assert.deepEqual(b?.swiss[1], { record: '3-0', teamCodes: ['A', 'B'], teamImages: { A: 'ua' }, advanced: true, status: 'done' });
  assert.deepEqual(toStandingsResult({ bracket: { swiss: [{ teamCodes: 'A' }] } }).bracket?.swiss[0]?.teamCodes, []);
});

test('라운드·경기: 기본값(status=upcoming), 팀 코드 빈 문자열은 null, 숫자 id 는 문자열', () => {
  const b = toStandingsResult({
    bracket: {
      rounds: [
        {},
        {
          name: 'QF',
          matches: [
            {},
            {
              teamA: { teamCode: 'T1', teamName: 'a', imageUrl: 'u', gameWins: 2, won: true },
              teamB: { teamCode: '', gameWins: 'x', won: 'yes' },
              status: 'live',
              matchId: 123,
              scheduledTime: '2026-12-07T00:00:00Z',
              isFinal: true,
            },
            { teamA: 'bad', matchId: null },
            { matchId: 0 },
          ],
        },
      ],
    },
  }).bracket;
  assert.deepEqual(b?.rounds[0], { name: '', matches: [] });
  const ms = b?.rounds[1]?.matches ?? [];
  const emptyTeam = { teamCode: null, teamName: null, imageUrl: null, gameWins: null, won: null };
  assert.deepEqual(ms[0], { teamA: emptyTeam, teamB: emptyTeam, status: 'upcoming', matchId: null, scheduledTime: null, isFinal: false });
  assert.deepEqual(ms[1]?.teamA, { teamCode: 'T1', teamName: 'a', imageUrl: 'u', gameWins: 2, won: true });
  assert.deepEqual(ms[1]?.teamB, emptyTeam);
  assert.equal(ms[1]?.status, 'live');
  assert.equal(ms[1]?.matchId, '123');
  assert.equal(ms[1]?.scheduledTime?.toISOString(), '2026-12-07T00:00:00.000Z');
  assert.equal(ms[1]?.isFinal, true);
  assert.deepEqual(ms[2]?.teamA, emptyTeam);
  assert.equal(ms[2]?.matchId, null);
  assert.equal(ms[3]?.matchId, '0'); // 0 은 값이다
  assert.deepEqual(toStandingsResult({ bracket: { rounds: [{ matches: [{ teamA: { won: false } }] }] } }).bracket?.rounds[0]?.matches[0]?.teamA.won, false);
});
