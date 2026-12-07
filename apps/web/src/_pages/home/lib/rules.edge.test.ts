// 뮤테이션 테스트에서 살아남은 경계값 — 분/시간/일 전환점과 리그 칩 규칙.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { PlayerSubscription } from 'warding-api';

import { DISMISSED_NOTICE_KEY, minutesAgo, pickLeague, postAgo, standingsChips, subscribedOnly } from './rules';

test('minutesAgo: 59분→분, 60분→1시간, 1439분→23시간, 1440분→1일', () => {
  assert.deepEqual(minutesAgo(59), { unit: 'minutes', n: 59 });
  assert.deepEqual(minutesAgo(60), { unit: 'hours', n: 1 });
  assert.deepEqual(minutesAgo(1439), { unit: 'hours', n: 23 });
  assert.deepEqual(minutesAgo(1440), { unit: 'days', n: 1 });
  assert.deepEqual(minutesAgo(-5), { unit: 'minutes', n: 0 });
});

test('postAgo: 1시간 미만 방금, 정확히 1시간부터 시간, 24시간부터 일(반올림)', () => {
  const now = new Date('2026-12-07T12:00:00Z');
  const ago = (h: number) => new Date(now.getTime() - h * 3_600_000);
  assert.deepEqual(postAgo(ago(0.99), now), { unit: 'now', n: 0 });
  assert.deepEqual(postAgo(ago(1), now), { unit: 'hours', n: 1 });
  assert.deepEqual(postAgo(ago(23), now), { unit: 'hours', n: 23 });
  assert.deepEqual(postAgo(ago(24), now), { unit: 'days', n: 1 });
  assert.deepEqual(postAgo(ago(36), now), { unit: 'days', n: 2 }); // Dart `(h / 24).round()` 와 같다
  assert.equal(postAgo(null, now), null);
});

test('subscribedOnly: 구독한 선수만', () => {
  const p = (id: number, subscribed: boolean) => ({ playerId: id, subscribed }) as unknown as PlayerSubscription;
  assert.deepEqual(subscribedOnly([p(1, true), p(2, false), p(3, true)]).map((x) => x.playerId), [1, 3]);
});

test('standingsChips: ALL 과 순위표 정보가 없는(null) 리그는 뺀다, false 는 남긴다', () => {
  const l = [
    { code: 'ALL', standings: true },
    { code: 'LCK', standings: true },
    { code: 'LPL', standings: false },
    { code: 'LEC', standings: null },
  ];
  assert.deepEqual(standingsChips(l).map((x) => x.code), ['LCK', 'LPL']);
});

test('pickLeague: 요청 > 서버 기본 > 첫 번째, 고를 수 없는(false·null) 리그는 건너뛴다', () => {
  const chips = [
    { code: 'LPL', standings: false },
    { code: 'LCK', standings: true },
    { code: 'LEC', standings: true },
  ];
  assert.equal(pickLeague(chips, 'LEC', 'LCK'), 'LEC');
  assert.equal(pickLeague(chips, 'LPL', 'LEC'), 'LEC'); // 요청이 고를 수 없으면 서버 기본
  assert.equal(pickLeague(chips, undefined, 'LEC'), 'LEC');
  assert.equal(pickLeague(chips, undefined, 'LPL'), 'LCK'); // 기본도 못 고르면 첫 번째
  assert.equal(pickLeague([{ code: 'X', standings: null }], undefined, 'X'), null);
  assert.equal(pickLeague([], undefined, 'X'), null);
});

test('닫은 공지 저장 키는 Dart 와 같은 이름이다', () => {
  assert.equal(DISMISSED_NOTICE_KEY, 'warding.home.dismissedNoticeIds');
});
