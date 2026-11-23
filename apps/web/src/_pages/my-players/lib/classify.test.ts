import test from 'node:test';
import assert from 'node:assert/strict';
import type { FinishedSoloPlayer, LiveSoloPlayer, PlayerSubscription } from 'warding-api';

import { createTestTx } from '../../../shared/i18n/index.testing';

import {
  QUIET_VISIBLE_CAP,
  classify,
  filterEntries,
  formatElapsed,
  formatMinutesAgo,
  leagueCodesOf,
  liveElapsedSeconds,
  patchPlayer,
  quietView,
  visibleTeamCodes,
  type Filter,
} from './classify';

const player = (id: number, name: string, team = '', subscribed = true): PlayerSubscription => ({
  playerId: id,
  playerName: name,
  playerImageUrl: '',
  role: '',
  teamId: 0,
  teamCode: team,
  teamName: '',
  teamImageUrl: team === '' ? '' : `/logo/${team}.png`,
  subscribed,
  startEnabled: true,
  endEnabled: true,
});

const live = (name: string, elapsedSeconds: number): LiveSoloPlayer => ({
  name,
  teamCode: '',
  champion: '',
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

const done = (name: string, minutesAgo: number, won = true): FinishedSoloPlayer => ({
  name,
  teamCode: '',
  won,
  minutesAgo,
  durationMinutes: null,
  playerImageUrl: null,
  cheerTotal: 0,
  playerId: null,
});

const NONE: Filter = { query: '', teamCode: null, leagueCode: null, subscribedOnly: false };

test('분류: 솔랭 중 > 오늘 경기함 > 소식 없음', () => {
  const c = classify(
    [player(1, 'a'), player(2, 'b'), player(3, 'c')],
    { live: [live('a', 10)], finished: [done('b', 5)] },
  );
  assert.deepEqual(c.live.map((e) => e.player.playerName), ['a']);
  assert.deepEqual(c.played.map((e) => e.player.playerName), ['b']);
  assert.deepEqual(c.quiet.map((e) => e.player.playerName), ['c']);
});

test('진행 중이면 끝난 기록이 있어도 솔랭 중에만 둔다', () => {
  const c = classify([player(1, 'a')], { live: [live('a', 10)], finished: [done('a', 3)] });
  assert.equal(c.live.length, 1);
  assert.equal(c.played.length, 0);
});

test('끝난 경기는 선수당 가장 최근 1건이고, 같으면 먼저 온 쪽이다', () => {
  const c = classify([player(1, 'a')], {
    live: [],
    finished: [done('a', 30, false), done('a', 5, true), done('a', 5, false)],
  });
  assert.equal(c.played[0]!.finished!.minutesAgo, 5);
  assert.equal(c.played[0]!.finished!.won, true);
});

test('솔랭 중은 경과 짧은 순, 오늘 경기함은 최근 순, 소식 없음은 명단 순서', () => {
  const c = classify(
    [player(1, 'a'), player(2, 'b'), player(3, 'c'), player(4, 'd'), player(5, 'e'), player(6, 'f')],
    {
      live: [live('a', 900), live('b', 60)],
      finished: [done('c', 40), done('d', 2)],
    },
  );
  assert.deepEqual(c.live.map((e) => e.player.playerName), ['b', 'a']);
  assert.deepEqual(c.played.map((e) => e.player.playerName), ['d', 'c']);
  assert.deepEqual(c.quiet.map((e) => e.player.playerName), ['e', 'f']);
});

test('솔랭 상태를 못 받았으면(null) 전부 소식 없음이다', () => {
  const c = classify([player(1, 'a'), player(2, 'b')], null);
  assert.equal(c.quiet.length, 2);
});

test('팀 코드는 처음 나온 순서로 한 번씩, 빈 코드는 뺀다', () => {
  const c = classify([player(1, 'a', 'T1'), player(2, 'b', ''), player(3, 'c', 'GEN'), player(4, 'd', 'T1')], null);
  assert.deepEqual(c.teamCodes, ['T1', 'GEN']);
  assert.equal(c.teamLogos.T1, '/logo/T1.png');
});

test('필터: 이름 부분일치는 대소문자를 무시하고 앞뒤 공백을 뗀다', () => {
  const c = classify([player(1, 'Faker'), player(2, 'Deft')], null);
  const r = filterEntries(c.quiet, { ...NONE, query: '  FAK ' });
  assert.deepEqual(r.map((e) => e.player.playerName), ['Faker']);
});

test('필터: 아무것도 안 걸렸으면 같은 배열을 돌려준다', () => {
  const c = classify([player(1, 'a')], null);
  assert.equal(filterEntries(c.quiet, NONE), c.quiet);
});

test('필터: 리그·팀·구독 조합', () => {
  const c = classify(
    [player(1, 'a', 'T1', true), player(2, 'b', 'T1', false), player(3, 'c', 'BLG', true), player(4, 'd', 'ZZZ', true)],
    null,
  );
  const names = (f: Partial<Filter>) => filterEntries(c.quiet, { ...NONE, ...f }).map((e) => e.player.playerName);
  assert.deepEqual(names({ leagueCode: 'LCK' }), ['a', 'b']);
  assert.deepEqual(names({ leagueCode: 'LCK', subscribedOnly: true }), ['a']);
  assert.deepEqual(names({ teamCode: 'BLG' }), ['c']);
  // 맵에 없는 팀은 어느 리그에도 안 걸린다.
  assert.deepEqual(names({ leagueCode: 'LPL' }), ['c']);
});

test('리그 칩은 맵 순서, 맵에 없는 팀은 빠진다', () => {
  assert.deepEqual(leagueCodesOf(['BLG', 'T1', 'ZZZ', 'G2']), ['LCK', 'LPL', 'LEC']);
  assert.deepEqual(leagueCodesOf(['ZZZ']), []);
});

test('팀 칩은 고른 리그의 팀만', () => {
  assert.deepEqual(visibleTeamCodes(['T1', 'BLG', 'GEN'], 'LCK'), ['T1', 'GEN']);
  assert.deepEqual(visibleTeamCodes(['T1', 'BLG'], null), ['T1', 'BLG']);
});

test('소식 없음 접기: 상한 이하면 접기 버튼이 없다', () => {
  const entries = classify(Array.from({ length: QUIET_VISIBLE_CAP }, (_, i) => player(i + 1, `p${i}`)), null).quiet;
  const v = quietView(entries, false);
  assert.equal(v.collapsible, false);
  assert.equal(v.visible.length, QUIET_VISIBLE_CAP);
  assert.equal(v.hidden, 0);
});

test('소식 없음 접기: 접힘 → 앞 5명 + 숨은 수, 펼침 → 전부', () => {
  const entries = classify(Array.from({ length: 8 }, (_, i) => player(i + 1, `p${i}`)), null).quiet;
  const folded = quietView(entries, false);
  assert.equal(folded.visible.length, 5);
  assert.equal(folded.hidden, 3);
  assert.equal(folded.collapsible, true);
  const open = quietView(entries, true);
  assert.equal(open.visible.length, 8);
  assert.equal(open.hidden, 0);
  assert.equal(open.collapsible, true);
});

test('patchPlayer 는 한 명만 바꾸고 원본은 그대로다', () => {
  const before = [player(1, 'a', 'T1', false), player(2, 'b', 'T1', false)];
  const after = patchPlayer(before, 1, { subscribed: true });
  assert.equal(after[0]!.subscribed, true);
  assert.equal(after[1]!.subscribed, false);
  assert.equal(before[0]!.subscribed, false);
});

test('경과: 시작 시각이 있어도 스냅샷보다 작아지지 않는다', () => {
  const now = new Date('2030-01-01T00:10:00Z');
  assert.equal(liveElapsedSeconds(100, new Date('2030-01-01T00:00:00Z'), now), 600);
  // 기기 시계가 뒤처져 계산값이 작으면 스냅샷을 쓴다.
  assert.equal(liveElapsedSeconds(900, new Date('2030-01-01T00:00:00Z'), now), 900);
  assert.equal(liveElapsedSeconds(42, null, now), 42);
});

test('경과 표기: m:ss, 한 시간 넘으면 h:mm:ss', () => {
  assert.equal(formatElapsed(0), '0:00');
  assert.equal(formatElapsed(65), '1:05');
  assert.equal(formatElapsed(3599), '59:59');
  assert.equal(formatElapsed(3600), '1:00:00');
  assert.equal(formatElapsed(3725), '1:02:05');
});

test('몇 분 전: 60분부터 시간 단위(내림)', () => {
  const tx = (locale: 'ko' | 'en') => createTestTx(locale, 'myPlayers');
  assert.equal(formatMinutesAgo(0, tx('ko')), '0분 전');
  assert.equal(formatMinutesAgo(59, tx('ko')), '59분 전');
  assert.equal(formatMinutesAgo(60, tx('ko')), '1시간 전');
  assert.equal(formatMinutesAgo(179, tx('ko')), '2시간 전');
  assert.equal(formatMinutesAgo(59, tx('en')), '59m ago');
  assert.equal(formatMinutesAgo(179, tx('en')), '2h ago');
});
