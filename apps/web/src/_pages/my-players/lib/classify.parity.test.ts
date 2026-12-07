import test from 'node:test';
import assert from 'node:assert/strict';
import type { FinishedSoloPlayer, LiveSoloPlayer, PlayerSubscription, SoloRankSnapshot } from 'warding-api';

import { classify, filterEntries, formatElapsed, liveElapsedSeconds, quietView, type Filter } from './classify';

const TEAMS = ['T1', 'GEN', 'HLE', 'KT', 'DK', 'BFX', 'NS', 'DRX', 'BRO', 'DNF'];
const NAMED: Record<string, string[]> = { T1: ['Faker', 'Keria', 'Oner'], GEN: ['Chovy', 'Canyon'] };

const sub = (name: string, teamCode: string): PlayerSubscription => ({
  playerId: 0,
  playerName: name,
  playerImageUrl: '',
  role: 'MID',
  teamId: 0,
  teamCode,
  teamName: teamCode,
  teamImageUrl: '',
  subscribed: true,
  startEnabled: true,
  endEnabled: true,
});

const hundred = (): PlayerSubscription[] =>
  TEAMS.flatMap((team) =>
    Array.from({ length: 10 }, (_, i) => sub(NAMED[team]?.[i] ?? `${team}-p${i}`, team)),
  );

const live = (name: string, team: string, elapsedSeconds: number): LiveSoloPlayer => ({
  name,
  teamCode: team,
  champion: '아리',
  elapsedSeconds,
  playerImageUrl: null,
  championImageUrl: null,
  startedAt: null,
  playerId: null,
  cheerTotal: 0,
  cheerMine: 0,
  platform: null,
  teamImageUrl: null,
});

const done = (name: string, team: string, minutesAgo: number): FinishedSoloPlayer => ({
  name,
  teamCode: team,
  won: true,
  minutesAgo,
  durationMinutes: null,
  playerImageUrl: null,
  cheerTotal: 0,
  playerId: null,
});

const snap = (): SoloRankSnapshot => ({
  live: [live('Faker', 'T1', 300), live('Chovy', 'GEN', 100)],
  finished: [
    done('Oner', 'T1', 12),
    done('Canyon', 'GEN', 40),
    done('Faker', 'T1', 90),
    done('Oner', 'T1', 200),
  ],
});

const NONE: Filter = { query: '', teamCode: null };
const names = (list: readonly { player: PlayerSubscription }[]) => list.map((e) => e.player.playerName);

test('Dart my_players_viewmodel_test — 솔랭 중 / 오늘 경기함 / 소식 없음 (100명)', () => {
  const c = classify(hundred(), snap());
  assert.deepEqual(names(c.live), ['Chovy', 'Faker']);
  assert.deepEqual(names(c.played), ['Oner', 'Canyon']);
  assert.equal(c.quiet.length, 96);
  assert.equal(c.live.length + c.played.length + c.quiet.length, 100);
  assert.ok(c.live.every((e) => e.status === 'live'));
  assert.equal(c.live[0]?.live?.name, 'Chovy');
  assert.ok(c.played.every((e) => e.status === 'played'));
  assert.ok(c.quiet.every((e) => e.status === 'quiet'));
});

test('Dart — 진행 중이면서 종료 기록도 있는 선수는 live 에만, 끝난 기록은 선수당 최근 1건', () => {
  const c = classify(hundred(), snap());
  assert.ok(names(c.live).includes('Faker'));
  assert.ok(!names(c.played).includes('Faker'));
  assert.ok(!names(c.quiet).includes('Faker'));
  assert.equal(c.played.find((e) => e.player.playerName === 'Oner')?.finished?.minutesAgo, 12);
});

test('Dart — 구독하지 않은 선수의 솔랭 기록은 무시한다', () => {
  const c = classify(hundred(), { live: [live('Zeus', 'HLE', 50)], finished: [done('Ruler', 'HLE', 5)] });
  assert.equal(c.live.length, 0);
  assert.equal(c.played.length, 0);
  assert.equal(c.quiet.length, 100);
});

test('Dart — 검색은 이름 부분일치·대소문자 무시로 세 그룹 모두에 적용된다', () => {
  const c = classify(hundred(), snap());
  const f = (query: string) => ({
    live: names(filterEntries(c.live, { ...NONE, query })),
    played: names(filterEntries(c.played, { ...NONE, query })),
    quiet: names(filterEntries(c.quiet, { ...NONE, query })),
  });
  assert.deepEqual(f('fak'), { live: ['Faker'], played: [], quiet: [] });
  const t1 = f('T1-P');
  assert.deepEqual(t1.live, []);
  assert.deepEqual(t1.quiet, ['T1-p3', 'T1-p4', 'T1-p5', 'T1-p6', 'T1-p7', 'T1-p8', 'T1-p9']);
  assert.equal(f('  ').quiet.length, 96);
});

test('Dart — 팀 필터는 해당 팀만, null 이면 전체', () => {
  const c = classify(hundred(), snap());
  const by = (teamCode: string | null) => ({
    live: filterEntries(c.live, { ...NONE, teamCode }),
    played: filterEntries(c.played, { ...NONE, teamCode }),
    quiet: filterEntries(c.quiet, { ...NONE, teamCode }),
  });
  const t1 = by('T1');
  assert.deepEqual(names(t1.live), ['Faker']);
  assert.deepEqual(names(t1.played), ['Oner']);
  assert.equal(t1.quiet.length, 8);
  assert.ok([...t1.live, ...t1.played, ...t1.quiet].every((e) => e.player.teamCode === 'T1'));
  const all = by(null);
  assert.equal(all.live.length + all.played.length + all.quiet.length, 100);
});

test('Dart — 검색과 팀 필터는 함께 적용된다', () => {
  const c = classify(hundred(), snap());
  const f: Filter = { query: 'c', teamCode: 'GEN' };
  assert.deepEqual(names(filterEntries(c.live, f)), ['Chovy']);
  assert.deepEqual(names(filterEntries(c.played, f)), ['Canyon']);
  assert.equal(filterEntries(c.quiet, f).length, 0);
  assert.equal(filterEntries(c.live, { ...f, teamCode: 'T1' }).length, 0);
});

test('Dart — teamCodes 는 구독 선수 소속팀을 처음 나온 순서대로 한 번씩', () => {
  assert.deepEqual(classify(hundred(), snap()).teamCodes, TEAMS);
});

test('Dart — 소식 없음 접기: 기본 5명, 숨긴 수 91, 펼치면 전부', () => {
  const quiet = classify(hundred(), snap()).quiet;
  const folded = quietView(quiet, false);
  assert.equal(folded.visible.length, 5);
  assert.equal(folded.hidden, 91);
  assert.equal(folded.collapsible, true);
  const open = quietView(quiet, true);
  assert.equal(open.visible.length, 96);
  assert.equal(open.hidden, 0);
});

test('Dart — 5명 이하면 숨긴 수는 0', () => {
  const quiet = classify(hundred(), snap()).quiet;
  const one = filterEntries(quiet, { query: 'gen-p9', teamCode: 'GEN' });
  assert.equal(one.length, 1);
  const v = quietView(one, false);
  assert.equal(v.hidden, 0);
  assert.equal(v.visible.length, 1);
  assert.equal(v.collapsible, false);
});

test('Dart — 솔랭 상태를 못 받았으면(null) 구독 선수는 전부 소식 없음, 명단이 비면 전부 빈 값', () => {
  assert.equal(classify(hundred(), null).quiet.length, 100);
  const empty = classify([], snap());
  assert.equal(empty.live.length + empty.played.length + empty.quiet.length, 0);
  assert.deepEqual(empty.teamCodes, []);
});

test('Dart live_elapsed_test — liveElapsedSeconds', () => {
  const now = new Date('2026-12-07T12:00:00Z');
  const ago = (s: number) => new Date(now.getTime() - s * 1000);
  assert.equal(liveElapsedSeconds(725, null, now), 725);
  assert.equal(liveElapsedSeconds(600, ago(1200), now), 1200);
  assert.equal(liveElapsedSeconds(725, now, now), 725);
  assert.equal(liveElapsedSeconds(600, ago(600), now), 600);
  assert.equal(liveElapsedSeconds(600, ago(601), now), 601);
});

test('Dart live_elapsed_test — formatElapsed', () => {
  assert.equal(formatElapsed(0), '0:00');
  assert.equal(formatElapsed(65), '1:05');
  assert.equal(formatElapsed(725), '12:05');
  assert.equal(formatElapsed(3599), '59:59');
  assert.equal(formatElapsed(3600), '1:00:00');
  assert.equal(formatElapsed(3725), '1:02:05');
});
