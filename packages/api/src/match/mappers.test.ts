// 경기 일정 매퍼 회귀 테스트 — `tsx --test` 로 돈다.
//
// fixture 는 실제 서버 응답이다(2026-11-24, 비회원 조회, utcOffset=540). 경기가
// 전부 `completed` 라(월즈 종료 후) **진행 중·예정 경기는 합성 입력**으로 본다.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  dateOnly,
  toCalendarDays,
  toFilterOptions,
  toMatchPage,
  toScheduleMatch,
  toScheduleMatches,
} from './mappers';
import { FALLBACK_LEAGUE_CODES, expandAllLeagues } from './leagues';
import { isLiveMatchStatus, liveSetNumber } from './status';

const here = dirname(fileURLToPath(import.meta.url));
const fx = (name: string) => JSON.parse(readFileSync(join(here, 'fixtures', `${name}.json`), 'utf8'));

test('하루 경기: 실제 응답을 옮긴다', () => {
  const ms = toScheduleMatches(fx('schedules-worlds-2026-11-01'));
  assert.equal(ms.length, 3);
  const m = ms[0]!;
  assert.equal(m.date, '2026-11-01');
  assert.match(m.scheduledTime, /^\d{2}:\d{2}$/);
  assert.equal(m.teamA.teamCode, 'KC');
  assert.equal(m.teamB.teamCode, 'MKOI');
  assert.equal(typeof m.teamA.score, 'number');
  assert.equal(m.bestOf, 3);
});

test('세트: 실제 응답에는 sets 가 없다 — games 로 채우지 않는다 (네이티브와 같다)', () => {
  const raw = fx('schedules-worlds-2026-11-01').matches[0];
  assert.equal(raw.sets, undefined);
  assert.ok(raw.games.length >= 1);
  assert.deepEqual(toScheduleMatch(raw).sets, []);
});

test('세트: sets 가 있으면 그걸 쓴다 (Dart 와 같다)', () => {
  const m = toScheduleMatch({ sets: [{ setNumber: 2, vodUrl: 'u' }] });
  assert.deepEqual(m.sets, [{ setNumber: 2, vodUrl: 'u' }]);
});

test('teamA·teamB 가 없으면 blueTeam·redTeam 을 본다, 둘 다 없으면 빈 팀이다', () => {
  const a = toScheduleMatch({ blueTeam: { teamCode: 'B', score: 1 }, redTeam: { teamCode: 'R' } });
  assert.equal(a.teamA.teamCode, 'B');
  assert.equal(a.teamB.teamCode, 'R');
  const b = toScheduleMatch({});
  assert.deepEqual(b.teamA, { teamName: '', teamCode: '', teamImageUrl: '', score: 0 });
  assert.equal(b.isSynced, false);
  assert.equal(b.liveStreamUrl, null);
});

test('leagueInfo 는 leagueName 으로도 온다', () => {
  assert.equal(toScheduleMatch({ leagueName: 'WORLDS' }).leagueInfo, 'WORLDS');
  assert.equal(toScheduleMatch({ leagueInfo: 'LCK', leagueName: 'X' }).leagueInfo, 'LCK');
});

test('날짜는 YYYY-MM-DD 문자열로만 다룬다', () => {
  assert.equal(dateOnly('2026-11-01T02:00:00+09:00'), '2026-11-01');
  assert.equal(dateOnly('2026-11-01'), '2026-11-01');
  assert.equal(dateOnly('nope'), null);
  assert.equal(dateOnly(null), null);
});

test('캘린더: 실제 응답', () => {
  const days = toCalendarDays(fx('calendar-worlds-2026-11'));
  assert.equal(days.length, 8);
  assert.equal(days[0]!.date, '2026-11-01');
  assert.equal(days[0]!.matchCount, 3);
  assert.equal(days[0]!.matches[0]!.displayText, 'KC vs MKOI');
});

test('캘린더: 날짜가 깨진 항목은 버린다', () => {
  assert.deepEqual(toCalendarDays({ dates: [{ date: 'x', matchCount: 1 }, { date: '2026-11-02' }] }), [
    { date: '2026-11-02', matchCount: 0, matches: [] },
  ]);
});

test('경기 목록 페이지: 커서와 방향', () => {
  const p = toMatchPage(fx('matches-lck'));
  assert.equal(p.matches.length, 20);
  assert.equal(p.hasNext, true);
  assert.equal(typeof p.nextCursor, 'string');
  assert.equal(p.prevCursor, null);
  assert.equal(p.hasPrev, false);
});

test('필터 선택지: 실제 응답', () => {
  const f = toFilterOptions(fx('filters-lck'));
  assert.equal(f.defaultLeague, 'WORLDS');
  assert.ok(f.leagues.some((l) => l.code === 'LCK'));
  assert.equal(f.teams.length, 10);
  assert.deepEqual(f.seasonYears, [2025, 2026]);
  assert.ok(f.leagues.every((l) => l.alarm === null || typeof l.alarm === 'boolean'));
});

test('필터: 아이콘이 빈 문자열이면 null 이다', () => {
  assert.equal(toFilterOptions({ leagues: [{ code: 'X', iconUrl: '' }] }).leagues[0]!.iconUrl, null);
});

test('진행 중 판정은 여러 표기를 받는다', () => {
  for (const s of ['live', 'LIVE', 'inProgress', 'in_progress', 'ongoing', '진행 중']) {
    assert.equal(isLiveMatchStatus(s), true, s);
  }
  for (const s of ['completed', 'upcoming', 'scheduled', '']) {
    assert.equal(isLiveMatchStatus(s), false, s);
  }
});

test('진행 중 세트 번호', () => {
  assert.equal(liveSetNumber(0, 0), 1);
  assert.equal(liveSetNumber(1, 1), 3);
  assert.equal(liveSetNumber(0, 0, 2), 3);
  assert.equal(liveSetNumber(60, 60), 99);
});

test('ALL 펼치기: ALL 하나뿐일 때만, 서버 목록 우선, 없으면 폴백', () => {
  assert.deepEqual(expandAllLeagues(['LCK']), ['LCK']);
  assert.deepEqual(expandAllLeagues(['LCK', 'LPL']), ['LCK', 'LPL']);
  assert.deepEqual(expandAllLeagues(['ALL'], ['ALL', 'LCK', 'LPL', 'LCK']), ['LCK', 'LPL']);
  assert.deepEqual(expandAllLeagues(['ALL']), [...FALLBACK_LEAGUE_CODES]);
  assert.deepEqual(expandAllLeagues(['ALL'], ['ALL']), [...FALLBACK_LEAGUE_CODES]);
});
