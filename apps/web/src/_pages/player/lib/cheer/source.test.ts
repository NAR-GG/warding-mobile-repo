import assert from 'node:assert/strict';
import test from 'node:test';

import { weeklyCheerSource } from '../hero/weeklyCheer';

import { mockCheerSource } from './source';

const NOW = new Date('2026-12-07T12:00:00.000Z');

test('이번 주 응원 수는 히어로와 같은 소스의 값이다', async () => {
  const d = await mockCheerSource.load({ playerId: 5, loggedIn: false, now: NOW });
  assert.equal(d.weeklyCount, await weeklyCheerSource.weeklyCheer(5));
  const other = await mockCheerSource.load({ playerId: 6, loggedIn: false, now: NOW });
  assert.notEqual(other.weeklyCount, d.weeklyCount);
});

test('비로그인 랭킹은 1~3위 세 줄이고 내 줄이 없다', async () => {
  const d = await mockCheerSource.load({ playerId: 5, loggedIn: false, now: NOW });
  assert.deepEqual(
    d.ranking.map((r) => [r.rank, r.nickname, r.count, r.mine]),
    [
      [1, '탑신병자', 412, false],
      [2, '도란바라기', 377, false],
      [3, '크산테장인', 290, false],
    ],
  );
});

test('로그인이면 마지막에 내 줄(18위)이 붙는다', async () => {
  const d = await mockCheerSource.load({ playerId: 5, loggedIn: true, now: NOW });
  assert.equal(d.ranking.length, 4);
  assert.deepEqual(d.ranking[3], { rank: 18, nickname: '나', count: 41, mine: true });
  assert.equal(d.ranking.filter((r) => r.mine).length, 1);
});

test('한마디 3건의 id 는 선수별이고 작성 시각은 now 기준 10분·60분·26시간 전', async () => {
  const d = await mockCheerSource.load({ playerId: 9, loggedIn: false, now: NOW });
  assert.deepEqual(
    d.messages.map((m) => m.id),
    ['mock-9-m1', 'mock-9-m2', 'mock-9-m3'],
  );
  assert.deepEqual(
    d.messages.map((m) => (NOW.getTime() - new Date(m.createdAt).getTime()) / 60_000),
    [10, 60, 1560],
  );
  assert.equal(d.messages[0]?.createdAt, '2026-12-07T11:50:00.000Z');
});

test('한마디 내용·좋아요·내 것 여부, 전체 개수', async () => {
  const d = await mockCheerSource.load({ playerId: 9, loggedIn: true, now: NOW });
  assert.deepEqual(
    d.messages.map((m) => [m.nickname, m.likes, m.mine]),
    [
      ['도란바라기', 12, false],
      ['탑신병자', 31, false],
      ['크산테장인', 5, false],
    ],
  );
  assert.equal(d.messages[1]?.text, '스위스 3승 가즈아');
  assert.equal(d.messageTotal, 214);
});
