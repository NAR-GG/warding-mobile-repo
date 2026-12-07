// 구독 매퍼 기본값·정렬 경계 테스트 — 뮤테이션 테스트에서 살아남은 분기를 고정한다.
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  hasMorePlayers,
  sortPlayers,
  toPlayerSubscription,
  toPlayerSubscriptionPage,
  toPlayerSubscriptions,
  toTeamSubscription,
  toTeamSubscriptions,
} from './mappers';

const P_DEFAULT = {
  playerId: 0, playerName: '', playerImageUrl: '', role: '', teamId: 0, teamCode: '', teamName: '',
  teamImageUrl: '', subscribed: false, startEnabled: true, endEnabled: true,
};

test('선수 구독: 빈 객체 기본값(알림 플래그는 켜짐), 객체가 아니면 던진다', () => {
  assert.deepEqual(toPlayerSubscription({}), P_DEFAULT);
  assert.throws(() => toPlayerSubscription(null), /선수 구독/);
  assert.throws(() => toPlayerSubscription([]), TypeError);
  assert.deepEqual(
    toPlayerSubscription({ playerId: 1, playerName: 'a', playerImageUrl: 'u', role: 'mid', teamId: 2, teamCode: 'T', teamName: 'N', teamImageUrl: 'tu', subscribed: true, startEnabled: false, endEnabled: false }),
    { playerId: 1, playerName: 'a', playerImageUrl: 'u', role: 'mid', teamId: 2, teamCode: 'T', teamName: 'N', teamImageUrl: 'tu', subscribed: true, startEnabled: false, endEnabled: false },
  );
});

test('선수 구독 목록: 배열이 아니면 던지고 항목마다 매핑', () => {
  assert.throws(() => toPlayerSubscriptions({}), /선수 구독 목록/);
  assert.deepEqual(toPlayerSubscriptions([{}]), [P_DEFAULT]);
});

test('선수 페이지: 빈 객체는 content 길이 기준 기본값', () => {
  assert.throws(() => toPlayerSubscriptionPage(null), /선수 목록/);
  assert.deepEqual(toPlayerSubscriptionPage({}), { content: [], page: 0, size: 0, totalElements: 0, totalPages: 1 });
  assert.deepEqual(toPlayerSubscriptionPage({ content: [{}, {}] }), {
    content: [P_DEFAULT, P_DEFAULT], page: 0, size: 2, totalElements: 2, totalPages: 1,
  });
  assert.deepEqual(toPlayerSubscriptionPage({ content: 'x', page: 1, size: 5, totalElements: 11, totalPages: 3 }), {
    content: [], page: 1, size: 5, totalElements: 11, totalPages: 3,
  });
});

test('hasMorePlayers: 마지막 페이지 경계', () => {
  const p = (page: number, totalPages: number) => hasMorePlayers({ content: [], page, size: 0, totalElements: 0, totalPages });
  assert.equal(p(0, 2), true);
  assert.equal(p(1, 2), false);
  assert.equal(p(2, 2), false);
  assert.equal(p(0, 1), false);
});

test('팀 구독: 빈 객체 기본값(세트·라이브는 꺼짐, 세부 이벤트는 켜짐)', () => {
  assert.deepEqual(toTeamSubscription({}), {
    teamId: 0, teamCode: '', teamName: '', teamImageUrl: '', favoriteTeam: false, subscribed: false,
    setStartEnabled: false, setEndEnabled: false, liveEventEnabled: false,
    killEnabled: true, baronEnabled: true, dragonEnabled: true, towerEnabled: true, inhibitorEnabled: true,
  });
  assert.throws(() => toTeamSubscription(null), /팀 구독/);
  assert.throws(() => toTeamSubscriptions({}), /팀 구독 목록/);
  const t = toTeamSubscription({
    teamId: 3, teamCode: 'T', teamName: 'N', teamImageUrl: 'u', favoriteTeam: true, subscribed: true,
    setStartEnabled: true, setEndEnabled: true, liveEventEnabled: true,
    killEnabled: false, baronEnabled: false, dragonEnabled: false, towerEnabled: false, inhibitorEnabled: false,
  });
  assert.deepEqual(t, {
    teamId: 3, teamCode: 'T', teamName: 'N', teamImageUrl: 'u', favoriteTeam: true, subscribed: true,
    setStartEnabled: true, setEndEnabled: true, liveEventEnabled: true,
    killEnabled: false, baronEnabled: false, dragonEnabled: false, towerEnabled: false, inhibitorEnabled: false,
  });
  assert.equal(toTeamSubscriptions([{}]).length, 1);
});

const pl = (playerName: string, role: string) => ({ ...P_DEFAULT, playerName, role });

test('sortPlayers: 포지션순(top→support, 대소문자 무시, 모르는 포지션은 뒤) 후 이름순', () => {
  const src = [pl('d', 'support'), pl('b', 'MID'), pl('z', 'weird'), pl('a', 'top'), pl('c', 'Jungle'), pl('e', 'adc'), pl('B', 'top')];
  assert.deepEqual(sortPlayers(src, 'position').map((p) => p.playerName), ['a', 'B', 'c', 'b', 'e', 'd', 'z']);
});

test('sortPlayers: 이름순은 대소문자 무시·원본 불변, 같은 이름은 안정', () => {
  const src = [pl('b', 'top'), pl('A', 'top'), pl('a', 'mid'), pl('C', 'top')];
  const out = sortPlayers(src, 'name');
  assert.deepEqual(out.map((p) => p.playerName), ['A', 'a', 'b', 'C']);
  assert.equal(out[0]?.role, 'top');
  assert.equal(out[1]?.role, 'mid');
  assert.deepEqual(src.map((p) => p.playerName), ['b', 'A', 'a', 'C']);
});

test('sortPlayers: 같은 포지션·같은 이름이면 순서를 유지한다', () => {
  const a = { ...pl('x', 'top'), playerId: 1 };
  const b = { ...pl('x', 'top'), playerId: 2 };
  assert.deepEqual(sortPlayers([a, b], 'position').map((p) => p.playerId), [1, 2]);
  assert.deepEqual(sortPlayers([b, a], 'position').map((p) => p.playerId), [2, 1]);
});

test('sortPlayers: 모든 포지션이 알려진 순서에 있다(support 도 모르는 포지션보다 앞)', () => {
  const src = [pl('a', 'weird'), pl('z', 'support')];
  assert.deepEqual(sortPlayers(src, 'position').map((p) => p.playerName), ['z', 'a']);
  assert.deepEqual(sortPlayers([pl('a', 'weird'), pl('z', 'top')], 'position').map((p) => p.playerName), ['z', 'a']);
});

test('sortPlayers: 이름 비교의 세 갈래(작다·크다·같다)를 모든 입력 순서에서 확인', () => {
  const names = ['c', 'a', 'b'];
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const by of ['name', 'position'] as const) {
    for (const perm of perms) {
      const out = sortPlayers(perm.map((i) => pl(names[i]!, 'top')), by).map((p) => p.playerName);
      assert.deepEqual(out, ['a', 'b', 'c'], `${by} ${perm}`);
    }
  }
  const same = [{ ...pl('x', 'top'), playerId: 1 }, { ...pl('X', 'top'), playerId: 2 }, { ...pl('x', 'top'), playerId: 3 }];
  assert.deepEqual(sortPlayers(same, 'name').map((p) => p.playerId), [1, 2, 3]);
});
