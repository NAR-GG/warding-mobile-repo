// 경기 알림 매퍼 회귀 테스트 — `tsx --test` 로 돈다.
//
// **fixture 가 실제 응답이 아니다.** `/mobile/me/match-subscriptions` 는 로그인이
// 필요해 토큰 없이 실측하지 못했다. Dart `MatchSubscriptionStatus.fromJson` 의
// 필드명·기본값을 따른 합성 입력이다.

import test from 'node:test';
import assert from 'node:assert/strict';

import { toMatchAlarmBody, toMatchIds, toMatchSubscriptionStatus } from './mappers';

test('누락 필드는 켜짐이고 subscribed 는 꺼짐이다 (Dart 와 같다)', () => {
  const s = toMatchSubscriptionStatus({});
  assert.equal(s.subscribed, false);
  assert.equal(s.setStart && s.setEnd && s.liveEvent, true);
  assert.equal(s.kill && s.baron && s.dragon && s.tower && s.inhibitor, true);
});

test('꺼진 값은 꺼진 채로 읽는다', () => {
  const s = toMatchSubscriptionStatus({
    matchId: 'm1',
    subscribed: true,
    setEndEnabled: false,
    baronEnabled: false,
  });
  assert.equal(s.matchId, 'm1');
  assert.equal(s.subscribed, true);
  assert.equal(s.setEnd, false);
  assert.equal(s.baron, false);
  assert.equal(s.setStart, true);
});

test('요청 본문은 ...Enabled 이름으로 8개를 모두 보낸다', () => {
  const body = toMatchAlarmBody({
    setStart: true,
    setEnd: false,
    liveEvent: true,
    kill: true,
    baron: false,
    dragon: true,
    tower: true,
    inhibitor: false,
  });
  assert.deepEqual(Object.keys(body).sort(), [
    'baronEnabled',
    'dragonEnabled',
    'inhibitorEnabled',
    'killEnabled',
    'liveEventEnabled',
    'setEndEnabled',
    'setStartEnabled',
    'towerEnabled',
  ]);
  assert.equal(body.setEndEnabled, false);
});

test('구독 id 는 숫자여도 문자열로 본다', () => {
  assert.deepEqual(toMatchIds([1, 'a', 22]), ['1', 'a', '22']);
  assert.throws(() => toMatchIds({}), TypeError);
});
