// 구독 매퍼 회귀 테스트 — fixtures 는 실측 응답이다(GET 만; 변경 요청은 미실측).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  hasMorePlayers,
  sortPlayers,
  toPlayerSubscriptionPage,
  toPlayerSubscriptions,
  toTeamSubscriptions,
} from './mappers';

const load = (n: string): unknown =>
  JSON.parse(readFileSync(new URL(`./fixtures/${n}.json`, import.meta.url), 'utf8'));

test('내 선수 구독: 팀 필드 null 을 0/빈 문자열로 정규화한다', () => {
  const [p] = toPlayerSubscriptions(load('player-subscriptions'));
  assert.equal(p?.playerName, 'Deft');
  assert.equal(p?.teamId, 0);
  assert.equal(p?.teamCode, '');
  assert.equal(p?.subscribed, true);
  assert.equal(p?.startEnabled, true);
});

test('구독 가능 선수 페이지: 페이징 정보와 hasMore', () => {
  const page = toPlayerSubscriptionPage(load('available-players'));
  assert.equal(page.content.length, 20);
  assert.equal(page.totalPages, 6);
  assert.equal(hasMorePlayers(page), true);
  assert.equal(hasMorePlayers({ ...page, page: 5 }), false);
  // 실측: endEnabled false 도 그대로 온다
  assert.ok(page.content.some((p) => p.endEnabled === false));
});

test('팀 구독: 알림 플래그', () => {
  const [t] = toTeamSubscriptions(load('team-subscriptions'));
  assert.equal(t?.teamCode, 'T1');
  assert.equal(t?.liveEventEnabled, false);
  assert.equal(t?.killEnabled, true);
  const all = toTeamSubscriptions(load('available-teams'));
  assert.equal(all.length, 10);
});

test('경기 구독이 빈 배열이어도 터지지 않는다', () => {
  assert.deepEqual(toPlayerSubscriptions(load('match-subscriptions')), []);
});

test('누락 필드는 Dart 기본값을 따른다', () => {
  const [t] = toTeamSubscriptions([{ teamId: 1 }]);
  assert.equal(t?.setStartEnabled, false);
  assert.equal(t?.killEnabled, true);
});

test('정렬: 포지션순은 TOP→SUP, 알 수 없는 포지션은 뒤, 이름순은 소문자 비교', () => {
  const mk = (playerName: string, role: string) =>
    ({ ...toPlayerSubscriptions([{ playerId: 1, playerName, role }])[0]! });
  const list = [mk('b', 'ADC'), mk('z', 'Top'), mk('a', 'Support'), mk('c', '??'), mk('A', 'Top')];
  assert.deepEqual(sortPlayers(list, 'position').map((p) => p.playerName), ['A', 'z', 'b', 'a', 'c']);
  assert.deepEqual(sortPlayers(list, 'name').map((p) => p.playerName), ['a', 'A', 'b', 'c', 'z']);
});
