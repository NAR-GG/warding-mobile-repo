import assert from 'node:assert/strict';
import test from 'node:test';

import type { PlayerCheerMessage, PlayerCheerSummary } from 'warding-api';

import { appendMessages, toCheerData, toCheerMessage, toRankRows, withLike } from './map';
import type { CheerMessage } from './types';

const HOST = 'https://api.example.com';
const rank = (r: number, id: number, name: string, count: number) => ({ rank: r, memberId: id, memberName: name, count });
const summary = (over: Partial<PlayerCheerSummary> = {}): PlayerCheerSummary => ({
  weekStart: '2026-12-07',
  weekTotal: 1234,
  ranking: [rank(1, 11, 'A', 412), rank(2, 12, '', 377), rank(3, 13, 'C', 290)],
  me: null,
  ...over,
});
const msg = (over: Partial<PlayerCheerMessage> = {}): PlayerCheerMessage => ({
  id: 9,
  memberId: 11,
  memberName: '탑신병자',
  memberProfileImageUrl: null,
  body: '가자',
  likeCount: 3,
  likedByMe: false,
  mine: false,
  createdAt: new Date('2026-12-08T01:00:00Z'),
  ...over,
});

test('랭킹: 비회원(me 없음)은 서버가 준 상위 줄 그대로, 내 줄 표시가 없다', () => {
  const rows = toRankRows(summary());
  assert.deepEqual(rows.map((r) => [r.rank, r.nickname, r.count, r.mine]), [
    [1, 'A', 412, false],
    [2, '', 377, false],
    [3, 'C', 290, false],
  ]);
});

test('랭킹: 내가 3위 밖이면 마지막에 내 줄(mine)이 붙는다', () => {
  const rows = toRankRows(summary({ me: rank(18, 99, '나', 41) }));
  assert.equal(rows.length, 4);
  assert.deepEqual(rows[3], { rank: 18, nickname: '나', count: 41, mine: true });
  assert.equal(rows.filter((r) => r.mine).length, 1);
});

test('랭킹: 내가 3위 안이면 중복 줄 없이 그 줄이 mine 이다', () => {
  const rows = toRankRows(summary({ me: rank(2, 12, '', 377) }));
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.map((r) => r.mine), [false, true, false]);
});

test('한마디: 필드를 화면 모양으로 옮기고 시각은 ISO, 사진 주소는 절대 URL', () => {
  const m = toCheerMessage(msg({ memberProfileImageUrl: '/img/a.png', likedByMe: true, mine: true }), HOST);
  assert.equal(m.id, 9);
  assert.equal(m.nickname, '탑신병자');
  assert.equal(m.text, '가자');
  assert.equal(m.likes, 3);
  assert.equal(m.liked, true);
  assert.equal(m.mine, true);
  assert.equal(m.createdAt, '2026-12-08T01:00:00.000Z');
  assert.equal(m.avatarUrl, `${HOST}/img/a.png`);
});

test('한마디: 시각·사진이 없으면 null', () => {
  const m = toCheerMessage(msg({ createdAt: null }), HOST);
  assert.equal(m.createdAt, null);
  assert.equal(m.avatarUrl, null);
});

test('toCheerData: 합계·랭킹·한마디·전체 수·커서', () => {
  const d = toCheerData(summary(), { total: 214, items: [msg({ id: 2 }), msg({ id: 0 })], nextCursor: 2 }, HOST);
  assert.equal(d.weeklyCount, 1234);
  assert.equal(d.ranking.length, 3);
  assert.deepEqual(d.messages.map((m) => m.id), [2]); // id 0 은 깨진 항목이라 뺀다
  assert.equal(d.messageTotal, 214);
  assert.equal(d.nextCursor, 2);
});

test('toCheerData: 한마디를 못 받았으면(null) 빈 목록·0·커서 없음', () => {
  const d = toCheerData(summary(), null, HOST);
  assert.deepEqual([d.messages, d.messageTotal, d.nextCursor], [[], 0, null]);
});

const cm = (id: number, over: Partial<CheerMessage> = {}): CheerMessage => ({
  id, nickname: 'x', avatarUrl: null, text: 't', createdAt: null, likes: 1, liked: false, mine: false, ...over,
});

test('appendMessages: 겹치는 id 는 한 번만, 순서는 유지', () => {
  assert.deepEqual(appendMessages([cm(3), cm(2)], [cm(2), cm(1)]).map((m) => m.id), [3, 2, 1]);
  assert.deepEqual(appendMessages([], []).length, 0);
});

test('withLike: 켜면 +1·끄면 -1, 이미 그 상태면 그대로, 0 밑으로 안 내려간다', () => {
  const on = withLike([cm(1), cm(2)], 1, true);
  assert.deepEqual([on[0]?.liked, on[0]?.likes, on[1]?.likes], [true, 2, 1]);
  assert.equal(withLike(on, 1, true)[0]?.likes, 2);
  const off = withLike(on, 1, false);
  assert.deepEqual([off[0]?.liked, off[0]?.likes], [false, 1]);
  assert.equal(withLike([cm(1, { liked: true, likes: 0 })], 1, false)[0]?.likes, 0);
  assert.equal(withLike([cm(1)], 99, true)[0]?.likes, 1);
});
