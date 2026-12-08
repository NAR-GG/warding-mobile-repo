import assert from 'node:assert/strict';
import test from 'node:test';

import { hasBracket } from './types';
import { toStandingsResult } from './mappers';

test('Dart standing_test — 지원 리그는 groups·rows 를 그대로 옮긴다', () => {
  const r = toStandingsResult({
    league: 'LCK',
    supported: true,
    reason: null,
    scopeLabel: '정규시즌',
    groups: [
      {
        name: '레전드 그룹',
        rows: [{ rank: 1, teamCode: 'GEN', teamName: 'Gen.G', imageUrl: 'https://x/gen.png', wins: 19, losses: 7, setDiff: 22 }],
      },
    ],
  });
  assert.equal(r.supported, true);
  assert.equal(r.scopeLabel, '정규시즌');
  const row = r.groups[0]!.rows[0]!;
  assert.equal(row.rank, 1);
  assert.equal(row.teamCode, 'GEN');
  assert.equal(row.imageUrl, 'https://x/gen.png');
  assert.equal(row.setDiff, 22);
});

test('Dart standing_test — 필드가 없어도 기본값으로 채운다', () => {
  const r = toStandingsResult({});
  assert.equal(r.supported, false);
  assert.deepEqual(r.groups, []);
});

test('Dart standings_bracket_test — hasBracket 은 reason 이 아니라 bracket 데이터로만 판단한다', () => {
  assert.equal(hasBracket(toStandingsResult({ league: 'WORLDS', supported: false, reason: 'BRACKET_ONLY', groups: [] })), false);
  assert.equal(hasBracket(toStandingsResult({ league: 'LCK', supported: true, reason: null, groups: [] })), false);
  const withBracket = toStandingsResult({
    league: 'ASIAN_GAMES',
    supported: false,
    reason: null,
    groups: [],
    bracket: { rounds: [{ name: '결승', matches: [{ teamA: { teamCode: 'KOR' }, teamB: { teamCode: 'TPE' } }] }] },
  });
  assert.equal(hasBracket(withBracket), true);
});

test('Dart standings_bracket_test — 스위스·라운드가 모두 비면 대진이 아니다', () => {
  assert.equal(hasBracket(toStandingsResult({ league: 'X', reason: 'BRACKET_ONLY', groups: [], bracket: { swiss: [], rounds: [] } })), false);
});

test('Dart standings_bracket_test — bracket 을 스위스 행·라운드·경기로 옮긴다', () => {
  const r = toStandingsResult({
    league: 'ASIAN_GAMES',
    supported: false,
    reason: 'BRACKET_ONLY',
    scopeLabel: '녹아웃 스테이지',
    groups: [],
    bracket: {
      swiss: [{ record: '3-0', teamCodes: ['KOR', 'TPE'], advanced: true }],
      rounds: [
        {
          name: '4강',
          matches: [
            {
              matchId: 'm1',
              status: 'done',
              isFinal: false,
              teamA: { teamCode: 'KOR', teamName: '대한민국', imageUrl: 'https://api.nar.kr/images/flags/kor.png', gameWins: 2, won: true },
              teamB: { teamCode: 'VIE', gameWins: 0, won: false },
            },
            { status: 'upcoming', isFinal: true, teamA: { teamCode: null }, teamB: { teamCode: 'TPE' } },
          ],
        },
      ],
    },
  });
  assert.equal(hasBracket(r), true);
  assert.equal(r.scopeLabel, '녹아웃 스테이지');
  const swiss = r.bracket!.swiss;
  assert.equal(swiss.length, 1);
  assert.equal(swiss[0]!.record, '3-0');
  assert.deepEqual(swiss[0]!.teamCodes, ['KOR', 'TPE']);
  assert.equal(swiss[0]!.advanced, true);

  assert.equal(r.bracket!.rounds.length, 1);
  const round = r.bracket!.rounds[0]!;
  assert.equal(round.name, '4강');
  assert.equal(round.matches.length, 2);
  const [m1, m2] = round.matches;
  assert.equal(m1!.status, 'done');
  assert.equal(m1!.teamA.teamCode, 'KOR');
  assert.equal(m1!.teamA.imageUrl, 'https://api.nar.kr/images/flags/kor.png');
  assert.equal(m1!.teamA.won, true);
  assert.equal(m1!.teamB.gameWins, 0);
  assert.equal(m2!.teamA.teamCode, null);
  assert.equal(m2!.teamB.teamCode, 'TPE');
  assert.equal(m2!.isFinal, true);
  assert.equal(m2!.status, 'upcoming');
});

test('Dart standings_bracket_test — live 상태와 경기 시각·세트 스코어를 그대로 옮긴다', () => {
  const r = toStandingsResult({
    league: 'ASIAN_GAMES',
    reason: 'BRACKET_ONLY',
    groups: [],
    bracket: {
      rounds: [
        {
          name: '결승',
          matches: [
            { status: 'live', scheduledTime: '2026-10-08T16:30:00+09:00', teamA: { teamCode: 'KOR' }, teamB: { teamCode: 'TPE' } },
            { status: 'live', scheduledTime: '2026-10-08T16:30:00+09:00', teamA: { teamCode: 'T1' }, teamB: { teamCode: 'GEN', gameWins: 1 } },
          ],
        },
      ],
    },
  });
  const [noScore, withScore] = r.bracket!.rounds[0]!.matches;
  assert.equal(noScore!.status, 'live');
  assert.equal(noScore!.scheduledTime?.toISOString(), '2026-10-08T07:30:00.000Z');
  assert.equal(noScore!.teamA.gameWins, null);
  assert.equal(noScore!.teamB.gameWins, null);
  assert.equal(withScore!.status, 'live');
  assert.equal(withScore!.teamA.gameWins, null);
  assert.equal(withScore!.teamB.gameWins, 1);
});

test('Dart standings_bracket_test — 모르는 status 는 그대로 보존되어 live·done 이 아닌 값이 된다', () => {
  const r = toStandingsResult({
    league: 'X',
    reason: 'BRACKET_ONLY',
    groups: [],
    bracket: { rounds: [{ name: '8강', matches: [{ status: '처음보는값', teamA: { teamCode: 'A' }, teamB: { teamCode: 'B' } }] }] },
  });
  const m = r.bracket!.rounds[0]!.matches[0]!;
  assert.notEqual(m.status, 'live');
  assert.notEqual(m.status, 'done');
  assert.equal(m.scheduledTime, null);
});

test('Dart standings_bracket_test — 스위스 teams[] 로고는 코드별로 담고 없으면 비어 있다', () => {
  const b = toStandingsResult({
    bracket: {
      swiss: [
        {
          record: '2-0',
          teamCodes: ['KT', 'WE'],
          teams: [
            { teamCode: 'KT', teamName: 'kt Rolster', imageUrl: null },
            { teamCode: 'WE', teamName: 'Team WE', imageUrl: 'https://x/we.png' },
          ],
          advanced: true,
        },
        { record: '1-2', teamCodes: ['JDG'], advanced: false },
      ],
    },
  }).bracket!;
  assert.deepEqual(b.swiss[0]!.teamImages, { WE: 'https://x/we.png' });
  assert.deepEqual(b.swiss[1]!.teamImages, {});
});

test('Dart standings_bracket_test — 스위스 status 문자열을 그대로 옮기고 없으면 null 이다', () => {
  const b = toStandingsResult({
    bracket: {
      swiss: [
        { record: '3-0', teamCodes: ['T1'], advanced: true, status: 'ADVANCED' },
        { record: '1-1', teamCodes: ['GEN'], advanced: false, status: 'ACTIVE' },
        { record: '0-3', teamCodes: ['C9'], advanced: false, status: 'ELIMINATED' },
        { record: '1-2', teamCodes: ['FLY'], advanced: false },
      ],
    },
  }).bracket!;
  assert.deepEqual(
    b.swiss.map((r) => r.status),
    ['ADVANCED', 'ACTIVE', 'ELIMINATED', null],
  );
});
