// 경기 알림 매퍼 경계 테스트 — 뮤테이션 테스트에서 살아남은 분기를 고정한다.
import assert from 'node:assert/strict';
import test from 'node:test';

import { toMatchAlarmBody, toMatchIds, toMatchSubscriptionStatus } from './mappers';

test('빈 객체: matchId 는 빈 문자열, subscribed 꺼짐, 나머지 8종은 켜짐', () => {
  assert.deepEqual(toMatchSubscriptionStatus({}), {
    matchId: '',
    subscribed: false,
    setStart: true,
    setEnd: true,
    liveEvent: true,
    kill: true,
    baron: true,
    dragon: true,
    tower: true,
    inhibitor: true,
  });
});

test('필드마다 독립적으로 읽는다 — 하나만 꺼도 다른 것은 안 바뀐다', () => {
  const keys = ['setStartEnabled', 'setEndEnabled', 'liveEventEnabled', 'killEnabled', 'baronEnabled', 'dragonEnabled', 'towerEnabled', 'inhibitorEnabled'];
  const names = ['setStart', 'setEnd', 'liveEvent', 'kill', 'baron', 'dragon', 'tower', 'inhibitor'] as const;
  keys.forEach((k, i) => {
    const s = toMatchSubscriptionStatus({ matchId: 'm1', subscribed: true, [k]: false });
    assert.equal(s.matchId, 'm1');
    assert.equal(s.subscribed, true);
    names.forEach((n, j) => assert.equal(s[n], j !== i, `${k} → ${n}`));
  });
});

test('타입이 어긋난 값은 기본값(켜짐/꺼짐)으로 떨어진다', () => {
  const s = toMatchSubscriptionStatus({ matchId: 5, subscribed: 'yes', killEnabled: 'no', setEndEnabled: null });
  assert.equal(s.matchId, '');
  assert.equal(s.subscribed, false);
  assert.equal(s.kill, true);
  assert.equal(s.setEnd, true);
});

test('요청 본문 ↔ 응답 읽기가 왕복한다', () => {
  const flags = { setStart: true, setEnd: false, liveEvent: true, kill: false, baron: true, dragon: false, tower: true, inhibitor: false };
  const back = toMatchSubscriptionStatus({ matchId: 'm', subscribed: true, ...toMatchAlarmBody(flags) });
  assert.deepEqual({ ...back, matchId: undefined, subscribed: undefined }, { ...flags, matchId: undefined, subscribed: undefined });
});

test('구독 id: 배열이 아니면 던지고, 빈 배열·숫자·문자열을 문자열로 돌려준다', () => {
  assert.throws(() => toMatchIds({}), { name: 'TypeError', message: /match-subscriptions/ });
  assert.throws(() => toMatchIds('1'), TypeError);
  assert.deepEqual(toMatchIds([]), []);
  assert.deepEqual(toMatchIds([1, 'b', 2.5]), ['1', 'b', '2.5']);
});
