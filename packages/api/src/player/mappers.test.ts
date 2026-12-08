// 선수 매퍼 회귀 테스트 — `tsx --test` 로 돈다.
//
// fixture 는 실제 서버 응답이다(2026-11-23, 선수 339, 비회원 조회). 타입 체크는
// 런타임 응답을 보지 않으므로 이쪽이 실제 형식을 지킨다.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

import { serverDate } from '../json';
import {
  toPlayerDetail,
  toPlayerSoloRank,
  toPlayerWorlds,
} from './mappers';

const here = dirname(fileURLToPath(import.meta.url));
const fx = (name: string) =>
  JSON.parse(readFileSync(join(here, 'fixtures', `${name}.json`), 'utf8'));

test('상세: 실제 응답을 옮긴다', () => {
  const d = toPlayerDetail(fx('player-detail'));
  assert.equal(d.playerId, 339);
  assert.ok(d.playerName.length > 0);
  assert.equal(typeof d.subscribed, 'boolean');
  assert.equal(d.live, null);
  assert.ok(d.lastGame !== null);
  assert.equal(typeof d.lastGame?.win, 'boolean');
  assert.ok(d.lastGame?.endedAt instanceof Date);
  assert.equal(typeof d.stats.subscriberCount, 'number');
});

test('상세: 알림 기본값은 시작 켜짐·종료 꺼짐 (Dart 와 같다)', () => {
  const d = toPlayerDetail({});
  assert.equal(d.startEnabled, true);
  assert.equal(d.endEnabled, false);
  assert.equal(d.subscribed, false);
  assert.equal(d.nextMatch, null);
});

test('솔랭: 계정·최근·챔피언·게임', () => {
  const s = toPlayerSoloRank(fx('player-solo-rank'));
  assert.ok(s.accounts.length > 0);
  assert.equal(typeof s.accounts[0]!.live, 'boolean');
  assert.equal(s.recent.games, s.recent.wins + s.recent.losses);
  assert.ok(s.recent.results.every((r) => typeof r === 'boolean'));
  assert.ok(s.champions.length > 0);
  assert.ok(s.games[0]!.endedAt instanceof Date);
  assert.deepEqual(s.metPlayers, []);
});

test('serverDate: offset 이 없으면 KST 로 읽는다', () => {
  assert.equal(serverDate('2026-11-12T04:24:10')?.toISOString(), '2026-11-11T19:24:10.000Z');
  assert.equal(serverDate('2026-11-12T04:24:10+09:00')?.toISOString(), '2026-11-11T19:24:10.000Z');
  assert.equal(serverDate('2026-11-07T01:06:38Z')?.toISOString(), '2026-11-07T01:06:38.000Z');
  assert.equal(serverDate(''), null);
  assert.equal(serverDate('nope'), null);
});

test('필드가 비어도 터지지 않는다', () => {
  assert.doesNotThrow(() => {
    toPlayerSoloRank({});
  });
});

test('상세: 빈 객체는 전부 기본값', () => {
  assert.deepEqual(toPlayerDetail({}), {
    playerId: 0,
    playerName: '',
    playerImageUrl: null,
    role: '',
    teamCode: '',
    teamName: '',
    teamImageUrl: null,
    subscribed: false,
    startEnabled: true,
    endEnabled: false,
    live: null,
    lastGame: null,
    nextMatch: null,
    stats: { subscriberCount: 0, cheers7d: 0 },
  });
});

test('상세: 중첩 객체(live·lastGame·nextMatch·stats)를 모두 채워 옮긴다', () => {
  const d = toPlayerDetail({
    playerId: 1,
    playerName: 'n',
    playerImageUrl: 'pi',
    role: 'MID',
    teamCode: 'T1',
    teamName: 'T1n',
    teamImageUrl: 'ti',
    subscribed: true,
    startEnabled: false,
    endEnabled: true,
    live: { championName: 'Ahri', championImageUrl: 'ci', startedAt: '2026-12-07T09:00:00', platform: 'KR', cheerTotal: 5, cheerMine: 2 },
    lastGame: { championName: 'Zed', championImageUrl: 'zi', win: true, kills: 1, deaths: 2, assists: 3, durationSeconds: 1800, endedAt: '2026-12-07T10:00:00Z' },
    nextMatch: {
      matchId: 99,
      leagueName: 'LCK',
      stage: 'R1',
      scheduledAt: '2026-12-08T18:00:00',
      bestOf: 3,
      team: { teamCode: 'A', teamName: 'An', teamImageUrl: 'ai', wins: 4, losses: 1 },
      opponent: { teamCode: 'B', teamName: 'Bn', wins: 2 },
      stakeLabel: 'final',
    },
    stats: { subscriberCount: 10, cheers7d: 7 },
  });
  assert.equal(d.subscribed, true);
  assert.equal(d.startEnabled, false);
  assert.equal(d.endEnabled, true);
  assert.deepEqual(d.live, {
    championName: 'Ahri',
    championImageUrl: 'ci',
    startedAt: new Date('2026-12-07T00:00:00Z'),
    platform: 'KR',
    cheerTotal: 5,
    cheerMine: 2,
  });
  assert.deepEqual(d.lastGame, {
    championName: 'Zed',
    championImageUrl: 'zi',
    win: true,
    kills: 1,
    deaths: 2,
    assists: 3,
    durationSeconds: 1800,
    endedAt: new Date('2026-12-07T10:00:00Z'),
  });
  assert.deepEqual(d.nextMatch, {
    matchId: '99',
    leagueName: 'LCK',
    stage: 'R1',
    scheduledAt: new Date('2026-12-08T09:00:00Z'),
    bestOf: 3,
    team: { teamCode: 'A', teamName: 'An', teamImageUrl: 'ai', wins: 4, losses: 1 },
    opponent: { teamCode: 'B', teamName: 'Bn', teamImageUrl: null, wins: 2, losses: 0 },
    stakeLabel: 'final',
  });
  assert.deepEqual(d.stats, { subscriberCount: 10, cheers7d: 7 });
});

test('상세: 빈 live·lastGame·nextMatch 객체는 기본값으로 채운 객체가 된다(null 아님)', () => {
  const d = toPlayerDetail({ live: {}, lastGame: {}, nextMatch: {} });
  assert.deepEqual(d.live, { championName: '', championImageUrl: null, startedAt: null, platform: null, cheerTotal: 0, cheerMine: 0 });
  assert.deepEqual(d.lastGame, {
    championName: '',
    championImageUrl: null,
    win: false,
    kills: 0,
    deaths: 0,
    assists: 0,
    durationSeconds: 0,
    endedAt: null,
  });
  assert.deepEqual(d.nextMatch, {
    matchId: '',
    leagueName: '',
    stage: '',
    scheduledAt: null,
    bestOf: 0,
    team: { teamCode: '', teamName: '', teamImageUrl: null, wins: 0, losses: 0 },
    opponent: { teamCode: '', teamName: '', teamImageUrl: null, wins: 0, losses: 0 },
    stakeLabel: null,
  });
  // 배열·원시값은 객체가 아니므로 null
  const n = toPlayerDetail({ live: [], lastGame: 'x', nextMatch: 3 });
  assert.equal(n.live, null);
  assert.equal(n.lastGame, null);
  assert.equal(n.nextMatch, null);
  // matchId 가 null 이면 빈 문자열("null" 아님)
  assert.equal(toPlayerDetail({ nextMatch: { matchId: null } }).nextMatch?.matchId, '');
});

test('솔랭: 빈 객체는 전부 기본값', () => {
  assert.deepEqual(toPlayerSoloRank({}), {
    accounts: [],
    recent: {
      games: 0,
      wins: 0,
      losses: 0,
      avgKills: 0,
      avgDeaths: 0,
      avgAssists: 0,
      kda: 0,
      gamesPerDay: 0,
      avgDurationSeconds: 0,
      results: [],
    },
    champions: [],
    games: [],
    metPlayers: [],
  });
});

test('솔랭: 모든 하위 목록을 채워 옮긴다', () => {
  const r = toPlayerSoloRank({
    accounts: [{ region: 'KR', riotId: 'a#1', tier: 'C', live: true }, { riotId: 'b' }],
    recent: { games: 10, wins: 6, losses: 4, avgKills: 1.5, avgDeaths: 2.5, avgAssists: 3.5, kda: 2.2, gamesPerDay: 0.5, avgDurationSeconds: 1700, results: [true, false, 'x', 1] },
    champions: [{ championName: 'Ahri', championImageUrl: 'ci', games: 3, wins: 2, kda: 4.5 }, {}],
    games: [
      { gameId: 77, championName: 'Zed', championImageUrl: 'zi', win: true, kills: 1, deaths: 2, assists: 3, durationSeconds: 1500, endedAt: '2026-12-07T09:00:00', cheerTotal: 4 },
      {},
    ],
    metPlayers: [
      { playerId: 3, playerName: 'm', playerImageUrl: 'mi', teamCode: 'T1', teamImageUrl: 'ti', sameTeamGames: 1, sameTeamWins: 2, opponentGames: 3, opponentWins: 4, opponentLosses: 5, lastMetAt: '2026-12-07T09:00:00Z' },
      {},
    ],
  });
  assert.deepEqual(r.accounts, [
    { region: 'KR', riotId: 'a#1', tier: 'C', live: true },
    { region: '', riotId: 'b', tier: null, live: false },
  ]);
  assert.deepEqual(r.recent.results, [true, false, false, false]);
  assert.deepEqual(r.recent, {
    games: 10,
    wins: 6,
    losses: 4,
    avgKills: 1.5,
    avgDeaths: 2.5,
    avgAssists: 3.5,
    kda: 2.2,
    gamesPerDay: 0.5,
    avgDurationSeconds: 1700,
    results: [true, false, false, false],
  });
  assert.deepEqual(r.champions, [
    { championName: 'Ahri', championImageUrl: 'ci', games: 3, wins: 2, kda: 4.5 },
    { championName: '', championImageUrl: null, games: 0, wins: 0, kda: 0 },
  ]);
  assert.deepEqual(r.games[0], {
    gameId: '77',
    championName: 'Zed',
    championImageUrl: 'zi',
    win: true,
    kills: 1,
    deaths: 2,
    assists: 3,
    durationSeconds: 1500,
    endedAt: new Date('2026-12-07T00:00:00Z'),
    cheerTotal: 4,
  });
  assert.deepEqual(r.games[1], {
    gameId: '',
    championName: '',
    championImageUrl: null,
    win: false,
    kills: 0,
    deaths: 0,
    assists: 0,
    durationSeconds: 0,
    endedAt: null,
    cheerTotal: 0,
  });
  assert.deepEqual(r.metPlayers[0], {
    playerId: 3,
    playerName: 'm',
    playerImageUrl: 'mi',
    teamCode: 'T1',
    teamImageUrl: 'ti',
    sameTeamGames: 1,
    sameTeamWins: 2,
    opponentGames: 3,
    opponentWins: 4,
    opponentLosses: 5,
    lastMetAt: new Date('2026-12-07T09:00:00Z'),
  });
  assert.deepEqual(r.metPlayers[1], {
    playerId: 0,
    playerName: '',
    playerImageUrl: null,
    teamCode: null,
    teamImageUrl: null,
    sameTeamGames: 0,
    sameTeamWins: 0,
    opponentGames: 0,
    opponentWins: 0,
    opponentLosses: 0,
    lastMetAt: null,
  });
});

test('월즈: 전적·세트 기록을 옮기고, null 은 "모름"으로 둔다', () => {
  const w = toPlayerWorlds(fx('player-worlds'));
  assert.deepEqual(w.record, { games: 22, wins: 15, losses: 7 });
  assert.equal(w.games.length, 6);
  const [g0, g1, g2] = w.games;
  // 실측: 평점·스테이지가 없는 세트는 null.
  assert.equal(g0?.rating, null);
  assert.equal(g0?.stage, null);
  assert.equal(g0?.win, false);
  assert.ok(g0?.playedAt instanceof Date);
  assert.equal(g0?.opponentTeamCode, 'T1');
  // 평점·스테이지가 있으면 평균과 문자열.
  assert.equal(g1?.rating, 3.5);
  assert.equal(g1?.stage, '스위스 3라운드');
  // 해외 팀처럼 코드가 없으면 null, 이름은 남는다.
  assert.equal(g2?.opponentTeamCode, null);
  assert.ok((g2?.opponentTeamName ?? '').length > 0);
});

test('월즈: 빈 응답·깨진 값에도 던지지 않는다', () => {
  assert.deepEqual(toPlayerWorlds({}), { record: { games: 0, wins: 0, losses: 0 }, games: [], rating: null });
  const w = toPlayerWorlds({ games: [{ win: 'x', rating: 'bad' }, 3, null] });
  assert.equal(w.games.length, 1);
  assert.equal(w.games[0]?.win, false);
  assert.equal(w.games[0]?.rating, null);
});

// ── 선수 페이지 팬 기능(응원·일정·위키) ─────────────────────────────────────
import {
  toHm,
  toPlayerCheerMessagePage,
  toPlayerCheerSummary,
  toPlayerSchedule,
  toPlayerWiki,
  toPlayerWikiRevisionDetail,
  toPlayerWikiRevisionPage,
} from './mappers';
import { playerFailureCode } from './failureCode';

test('응원(실서버, 비어 있음): 합계 0·랭킹 없음·내 순위 null', () => {
  const c = toPlayerCheerSummary(fx('player-cheers'));
  assert.equal(c.weekStart, '2026-12-07');
  assert.equal(c.weekTotal, 0);
  assert.deepEqual(c.ranking, []);
  assert.equal(c.me, null);
});

test('위키(실서버): 기본 섹션 3개·값 없는 기본 정보는 null·소속은 값이 있다', () => {
  const w = toPlayerWiki(fx('player-wiki'));
  assert.equal(w.playerId, 339);
  assert.deepEqual(w.sections.map((s) => s.id), ['career', 'playstyle', 'episode']);
  assert.ok(w.sections.every((s) => s.basic && !s.pendingDelete && s.paragraphs.length === 0));
  assert.equal(w.info.realName, null);
  assert.equal(w.info.teamName, 'Karmine Corp');
  assert.equal(w.version, 0);
  assert.equal(w.editBlocked, false);
  assert.deepEqual(w.pendingInfoFields, []);
});

test('응원 랭킹·한마디(스펙 예시): 이름이 없으면 빈 문자열, 시각이 offset 없으면 KST', () => {
  const f = fx('player-fan-populated');
  const c = toPlayerCheerSummary(f.cheers);
  assert.equal(c.weekTotal, 1234);
  assert.equal(c.ranking[1]?.memberName, '');
  assert.equal(c.me?.rank, 18);
  const p = toPlayerCheerMessagePage(f.messages);
  assert.equal(p.total, 214);
  assert.equal(p.nextCursor, 7);
  assert.equal(p.items[0]?.likedByMe, true);
  assert.equal(p.items[0]?.memberProfileImageUrl, null);
  assert.equal(p.items[1]?.mine, true);
  // "2026-12-07T10:00:00"(offset 없음) = KST 10:00 = 01:00Z
  assert.equal(p.items[1]?.createdAt?.toISOString(), '2026-12-07T01:00:00.000Z');
});

test('한마디 페이지: total 이 없으면 항목 수, 항목이 깨져도 터지지 않는다', () => {
  const p = toPlayerCheerMessagePage({ items: [{}, 'x', null] });
  assert.equal(p.total, 1);
  assert.equal(p.items[0]?.body, '');
  assert.equal(p.nextCursor, null);
});

test('시각: 문자열·배열·객체를 모두 HH:mm 으로, 범위 밖·이상한 값은 null', () => {
  assert.equal(toHm('17:00:00'), '17:00');
  assert.equal(toHm('9:05'), '09:05');
  assert.equal(toHm([9, 30]), '09:30');
  assert.equal(toHm({ hour: 14, minute: 5, second: 0, nano: 0 }), '14:05');
  assert.equal(toHm('24:00'), null);
  assert.equal(toHm({ hour: 1 }), null);
  assert.equal(toHm(null), null);
  assert.equal(toHm('abc'), null);
});

test('일정(스펙 예시): 경기는 팀 정보, 팬 일정은 상태·링크, 날짜 없는 항목은 뺀다', () => {
  const s = toPlayerSchedule(fx('player-fan-populated').schedule);
  assert.deepEqual(s.items.map((i) => i.id), ['m-5', 'f-2', 'f-3', 'f-4']);
  const [m, f2, f3, f4] = s.items;
  assert.equal(m?.type, 'MATCH');
  assert.equal(m?.time, '17:00');
  assert.equal(m?.match?.red.name, 'Gen.G');
  assert.equal(m?.match?.red.imageUrl, null);
  assert.equal(f2?.type, 'FAN');
  assert.equal(f2?.time, '14:05');
  assert.equal(f2?.status, 'PENDING');
  assert.equal(f2?.match, null);
  assert.equal(f3?.time, '09:30');
  assert.equal(f4?.time, null);
});

test('일정(실서버, 비어 있음)', () => {
  const s = toPlayerSchedule({ from: '2026-12-08', to: '2027-01-05', items: [] });
  assert.deepEqual(s, { from: '2026-12-08', to: '2027-01-05', items: [] });
});

test('위키 이력·상세(스펙 예시)', () => {
  const f = fx('player-fan-populated');
  const r = toPlayerWikiRevisionPage(f.revisions);
  assert.equal(r.items[0]?.id, 3);
  assert.deepEqual(r.items[0]?.sectionTitles, ['커리어']);
  assert.equal(r.items[0]?.pendingDeletes, 1);
  assert.equal(r.nextCursor, null);
  const d = toPlayerWikiRevisionDetail(f.revision);
  assert.equal(d.before[0]?.paragraphs[0]?.text, '옛 문단');
  assert.equal(d.after[0]?.paragraphs[0]?.pendingDelete, true);
  assert.equal(d.hidden, false);
});

test('위키: 빈 문자열 기본 정보는 null, 섹션 id 가 숫자여도 문자열', () => {
  const w = toPlayerWiki({ info: { realName: '  ', teamName: 'T1' }, sections: [{ id: 5, title: 'x', paragraphs: [{ id: 7, text: 'a' }] }] });
  assert.equal(w.info.realName, null);
  assert.equal(w.sections[0]?.id, '5');
  assert.equal(w.sections[0]?.paragraphs[0]?.id, '7');
});

test('서버 오류 코드: 본문에 든 코드를 찾고, 없으면 null', () => {
  assert.equal(playerFailureCode({ kind: 'unauthorized', cause: '{"code":"PLAYER_FAN_EDIT_BLOCKED"}' }), 'PLAYER_FAN_EDIT_BLOCKED');
  assert.equal(playerFailureCode({ kind: 'server', statusCode: 409, cause: 'PLAYER_WIKI_CONFLICT' }), 'PLAYER_WIKI_CONFLICT');
  assert.equal(playerFailureCode({ kind: 'unauthorized', cause: 'expired' }), null);
  assert.equal(playerFailureCode({ kind: 'network' }), null);
});

// ── 월즈 팬 평점·한줄평 ─────────────────────────────────────────────────────
import { toPlayerWorldsReviewPage } from './mappers';

test('월즈 팬 평점(실서버): 평균·참여 수·분포 5→1, 한줄평은 비어 있다', () => {
  const w = toPlayerWorlds(fx('player-worlds'));
  assert.ok(w.rating !== null);
  assert.equal(w.rating?.average, 4.2);
  assert.equal(w.rating?.count, 13);
  assert.deepEqual(w.rating?.distribution.map((d) => d.rating), [5, 4, 3, 2, 1]);
  assert.equal(w.rating?.distribution[0]?.percentage, 61.5);
  assert.deepEqual(w.rating?.reviews, []);
  assert.equal(w.rating?.reviewCount, 0);
});

test('월즈 팬 평점: rating 이 없으면 null, 한줄평이 있으면 옮긴다(스펙 예시)', () => {
  assert.equal(toPlayerWorlds({ record: {}, games: [] }).rating, null);
  const w = toPlayerWorlds({
    rating: {
      average: 4,
      count: 2,
      distribution: [],
      reviewCount: 5,
      reviews: [
        { ratingId: 1, gameId: 'g-9', participantId: 3, teamSide: 'Blue', rating: 5, comment: '굿', opponentTeamCode: 'T1', stage: '스위스 3라운드', createdAt: '2026-12-07T10:00:00' },
        { ratingId: 2, gameId: 77, rating: 3 },
      ],
    },
  });
  assert.equal(w.rating?.reviewCount, 5);
  const [a, b] = w.rating?.reviews ?? [];
  assert.equal(a?.stage, '스위스 3라운드');
  assert.equal(a?.opponentTeamCode, 'T1');
  assert.equal(a?.createdAt?.toISOString(), '2026-12-07T01:00:00.000Z'); // offset 없음 → KST
  assert.equal(b?.gameId, '77'); // 숫자 id 도 문자열
  assert.equal(b?.participantId, null);
  assert.equal(b?.comment, null);
});

test('월즈 한줄평 페이지(실서버, 비어 있음)', () => {
  assert.deepEqual(toPlayerWorldsReviewPage(fx('player-worlds-reviews')), { reviews: [], totalCount: 0, hasNext: false });
  const p = toPlayerWorldsReviewPage({ reviews: [{ ratingId: 1, gameId: 'g', rating: 4 }], hasNext: true });
  assert.equal(p.totalCount, 1);
  assert.equal(p.hasNext, true);
});

// ── 선수 전체 평점(리그·시즌 구분 없음) ─────────────────────────────────────
import { toPlayerRatingReviewPage, toPlayerRatings } from './mappers';

test('선수 전체 평점(실서버): 평균·참여 수·분포 5→1, 한줄평은 비어 있다', () => {
  const r = toPlayerRatings(fx('player-ratings'));
  assert.equal(r.average, 3.9);
  assert.equal(r.count, 29);
  assert.deepEqual(r.distribution.map((d) => d.rating), [5, 4, 3, 2, 1]);
  assert.equal(r.distribution[0]?.count, 17);
  assert.equal(r.distribution[0]?.percentage, 58.6);
  assert.deepEqual(r.reviews, []);
  assert.equal(r.reviewCount, 0);
});

test('선수 전체 평점: 한줄평의 leagueName 을 옮기고, 없으면 null(월즈 응답에도 같은 필드)', () => {
  // 스펙 예시 기반 — 실서버에는 아직 한줄평이 없어 응답으로 확인하지 못했다.
  const r = toPlayerRatings({
    average: 4,
    count: 2,
    distribution: [],
    reviewCount: 2,
    reviews: [
      { ratingId: 1, gameId: 'g-1', participantId: 3, rating: 5, comment: '굿', leagueName: 'LCK', stage: '1주 차', opponentTeamCode: 'T1', createdAt: '2026-12-07T10:00:00' },
      { ratingId: 2, gameId: 'g-2', rating: 3 },
    ],
  });
  assert.equal(r.reviews[0]?.leagueName, 'LCK');
  assert.equal(r.reviews[1]?.leagueName, null);
  assert.equal(toPlayerWorlds({ rating: { count: 1, reviews: [{ ratingId: 1, gameId: 'g', rating: 4, leagueName: 'WORLDS' }] } }).rating?.reviews[0]?.leagueName, 'WORLDS');
});

test('선수 전체 한줄평 페이지(실서버, 비어 있음)와 스펙 모양', () => {
  assert.deepEqual(toPlayerRatingReviewPage(fx('player-ratings-reviews')), { reviews: [], totalCount: 0, hasNext: false });
  const p = toPlayerRatingReviewPage({ reviews: [{ ratingId: 1, gameId: 'g', rating: 4, leagueName: 'LCK' }], totalCount: 9, hasNext: true });
  assert.equal(p.totalCount, 9);
  assert.equal(p.hasNext, true);
  assert.equal(p.reviews[0]?.leagueName, 'LCK');
});
