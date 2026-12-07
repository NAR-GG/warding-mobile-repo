import assert from 'node:assert/strict';
import test from 'node:test';

import type { MatchGame, MatchLiveEvent, MatchLiveEvents, ScheduleMatch } from 'warding-api';

import { deepLinkSet, initialSet, isSetLive, reselectSet, synthesizeNexusEvent, withNexusEvent, withoutSet } from './derive';

const game = (order: number, status: string, over: Partial<MatchGame> = {}): MatchGame =>
  ({ gameId: String(order), gameOrder: order, status, ...over }) as MatchGame;

const twoSets = [game(1, 'ENDED'), game(2, 'ENDED')];

test('Dart match_detail_deep_link_test — 기본은 마지막 종료 세트', () => {
  assert.equal(initialSet(twoSets, null), 2);
});

test('Dart match_detail_deep_link_test — 세트를 지정한 딥링크는 그 세트', () => {
  assert.equal(initialSet(twoSets, 1), 1);
});

test('Dart match_detail_deep_link_test — 세트 없이 탭만 지정하면 세트는 그대로(기본 규칙)', () => {
  assert.equal(initialSet(twoSets, null), 2);
});

test('Dart match_detail_deep_link_test — 목록에 없는 세트 번호는 무시', () => {
  assert.equal(initialSet(twoSets, 9), 2);
});

test('Dart match_detail_deep_link_test — 같은 딥링크가 여러 번 와도 같은 결과', () => {
  assert.deepEqual([1, 2, 3].map(() => initialSet(twoSets, 1)), [1, 1, 1]);
});

test('Dart _computeInitialSet — 세트 목록이 비면 요청한 세트, 없으면 1', () => {
  assert.equal(initialSet([], 3), 3);
  assert.equal(initialSet([], null), 1);
});

test('Dart match_detail_refresh_test — 보던 세트가 사라지면 남은 세트 중 기본 선택 규칙', () => {
  const threeSets = [game(1, 'ENDED'), game(2, 'ENDED'), game(3, 'LIVE')];
  assert.equal(initialSet(threeSets, null), 3);
  assert.equal(initialSet(threeSets.slice(0, 2), null), 2);
});

test('Dart match_detail_set_status_test — 종료된 세트를 보고 있으면 live 가 아니다', () => {
  const games = [game(1, 'ENDED'), game(2, 'SCHEDULED')];
  assert.equal(isSetLive(games, 1), false);
});

test('Dart match_detail_set_status_test — 진행 중인 세트를 보면 live, 기본 선택도 그 세트', () => {
  const games = [game(1, 'ENDED'), game(2, 'LIVE')];
  const set = initialSet(games, null);
  assert.equal(set, 2);
  assert.equal(isSetLive(games, set), true);
});

test('세트 목록에 없는 번호는 live 가 아니다', () => {
  assert.equal(isSetLive([game(1, 'LIVE')], 5), false);
});

const match = {
  matchId: 'm-1',
  teamA: { teamName: 'T1', teamCode: 'T1', teamImageUrl: '', score: 1 },
  teamB: { teamName: 'Gen.G', teamCode: 'GEN', teamImageUrl: '', score: 0 },
} as unknown as ScheduleMatch;

const baron = {
  type: 'baron', gameTime: '25:10', gameTimeSeconds: 1510, teamSide: 'Blue', teamName: 'T1',
  killer: null, victim: null, teamKillCount: null, subType: null, count: null,
} as MatchLiveEvent;

const liveEvents = (over: Partial<MatchLiveEvents> = {}): MatchLiveEvents =>
  ({ gameId: null, blueTeamName: null, blueTeamImageUrl: null, redTeamName: null, redTeamImageUrl: null, events: [], ...over }) as MatchLiveEvents;

const ended = (winner: string | null, order = 1) => [game(order, 'ENDED', { winnerTeamCode: winner })];

test('Dart match_detail_nexus_event_test — 세트 종료 + 승자(Blue) 확정이면 넥서스 이벤트가 맨 앞에 붙는다', () => {
  const data = liveEvents({ blueTeamName: 'T1', redTeamName: 'Gen.G', events: [baron] });
  const events = withNexusEvent(data, ended('T1'), 1, match)!.events;
  assert.equal(events.length, 2);
  assert.equal(events[0]!.type, 'nexus');
  assert.equal(events[0]!.teamSide, 'Blue');
  assert.equal(events[0]!.teamName, 'T1');
  assert.equal(events[0]!.gameTime, '25:10');
  assert.equal(events[0]!.gameTimeSeconds, 1510);
  assert.equal(events[1]!.type, 'baron');
});

test('Dart match_detail_nexus_event_test — 빈 배열이어도 넥서스 이벤트만 단독으로 나온다', () => {
  const events = withNexusEvent(liveEvents(), ended('GEN'), 1, match)!.events;
  assert.equal(events.length, 1);
  assert.equal(events[0]!.type, 'nexus');
  assert.equal(events[0]!.teamSide, 'Red');
  assert.equal(events[0]!.teamName, 'Gen.G');
  assert.equal(events[0]!.gameTime, '');
  assert.equal(events[0]!.gameTimeSeconds, 0);
});

test('Dart match_detail_nexus_event_test — 세트가 LIVE 면 붙이지 않는다', () => {
  assert.deepEqual(withNexusEvent(liveEvents(), [game(1, 'LIVE')], 1, match)!.events, []);
});

test('Dart match_detail_nexus_event_test — 승자 teamCode 가 어느 쪽과도 안 맞으면 붙이지 않는다', () => {
  assert.deepEqual(withNexusEvent(liveEvents(), ended('DK'), 1, match)!.events, []);
});

test('Dart match_detail_nexus_event_test — matchInfo 가 없으면 붙이지 않는다', () => {
  assert.equal(synthesizeNexusEvent(liveEvents(), ended('T1'), 1, null), null);
});

test('Dart match_detail_nexus_event_test — 라이브 이벤트 조회 자체가 실패했으면 붙이지 않는다', () => {
  assert.equal(withNexusEvent(null, ended('T1'), 1, match), null);
});

test('Dart match_detail_nexus_event_test — 사이드 스왑은 그 세트 API 기준으로 정한다', () => {
  const data = liveEvents({ blueTeamName: 'Gen.G', redTeamName: 'T1' });
  const events = withNexusEvent(data, ended('T1', 2), 2, match)!.events;
  assert.equal(events.length, 1);
  assert.equal(events[0]!.teamSide, 'Red');
  assert.equal(events[0]!.teamName, 'T1');
});

test('Dart match_detail_nexus_event_test — 실제 NEXUS 이벤트가 이미 있으면 중복 합성하지 않는다', () => {
  const real = { ...baron, type: 'nexus', gameTime: '30:00', gameTimeSeconds: 1800 } as MatchLiveEvent;
  const data = liveEvents({ blueTeamName: 'T1', redTeamName: 'Gen.G', events: [real] });
  assert.equal(withNexusEvent(data, ended('T1'), 1, match)!.events.length, 1);
});

test('Dart match_detail_refresh_test — 보던 세트가 있으면 유지, 사라지면 기본 선택 규칙', () => {
  const threeSets = [game(1, 'ENDED'), game(2, 'ENDED'), game(3, 'LIVE')];
  assert.equal(reselectSet(threeSets, 2), 2);
  assert.equal(reselectSet(threeSets.slice(0, 2), 3), 2);
  assert.equal(reselectSet([], 3), 3);
});

test('Dart selectSet — 다시 방문한 세트는 비우고 새로 받는다(평점 포함)', () => {
  const cache = { 1: 'a', 2: 'b' };
  assert.deepEqual(withoutSet(cache, 1), { 2: 'b' });
  assert.deepEqual(cache, { 1: 'a', 2: 'b' });
});

test('Dart applyDeepLink — 목록에 있는 다른 세트면 전환, 같거나 없으면 유지', () => {
  assert.equal(deepLinkSet(twoSets, 2, 1), 1);
  assert.equal(deepLinkSet(twoSets, 2, 2), 2);
  assert.equal(deepLinkSet(twoSets, 2, 9), 2);
  assert.equal(deepLinkSet(twoSets, 2, null), 2);
});

test('Dart applyDeepLink — 갱신된 목록에서 현재 세트가 사라졌으면 기본 규칙 뒤 요청 세트를 판단', () => {
  assert.equal(deepLinkSet(twoSets, 5, null), 2);
  assert.equal(deepLinkSet(twoSets, 5, 1), 1);
});
