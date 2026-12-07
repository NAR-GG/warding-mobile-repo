import test from 'node:test';
import assert from 'node:assert/strict';

import type { MyReviewItem } from 'warding-api';

import { groupByDate } from './groupByDate';

const kst = (y: number, m: number, d: number, h = 0) => new Date(Date.UTC(y, m - 1, d, h - 9));

function item(ratingId: number, createdAt: Date): MyReviewItem {
  return {
    ratingId,
    gameId: `g${ratingId}`,
    participantId: ratingId,
    playerId: ratingId,
    playerName: `P${ratingId}`,
    playerImageUrl: '',
    teamSide: 'BLUE',
    role: 'MID',
    championName: 'C',
    rating: 5,
    comment: null,
    createdAt,
    updatedAt: null,
    profileImageUrl: null,
    teamImageUrl: null,
    match: null,
  };
}

test('Dart 입력 그대로: 같은 날짜가 떨어져 있어도 첫 등장 순서로 묶는다', () => {
  const g = groupByDate([
    item(1, kst(2026, 4, 20, 10)),
    item(2, kst(2026, 4, 19, 9)),
    item(3, kst(2026, 4, 20, 8)),
  ]);

  assert.deepEqual([...g.keys()], ['2026.04.20', '2026.04.19']);
  assert.equal(g.get('2026.04.20')!.length, 2);
  assert.deepEqual(g.get('2026.04.20')!.map((i) => i.ratingId), [1, 3]);
});
