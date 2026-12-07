import assert from 'node:assert/strict';
import test from 'node:test';

import { mockRecordSource, recordSource } from './recordSource';

test('공개 소스는 목 구현이다', () => {
  assert.equal(recordSource, mockRecordSource);
});

test('대회 두 개: WORLDS 2026(부제 없음) · LCK 2026(정규 시즌)', async () => {
  const s = await recordSource.officialGames(1);
  assert.deepEqual(
    s.map((x) => [x.title, x.subtitle, x.games.length]),
    [
      ['WORLDS 2026', null, 3],
      ['LCK 2026', '정규 시즌', 1],
    ],
  );
});

test('WORLDS 첫 경기 값', async () => {
  const [worlds] = await recordSource.officialGames(1);
  assert.deepEqual(worlds?.games[0], {
    win: true,
    championName: 'KSante',
    opponent: 'CFO',
    note: '10.27 · 스위스',
    kills: 4,
    deaths: 1,
    assists: 7,
    rating: 4.5,
  });
});

test('승패 순서는 승·패·승 / 승', async () => {
  const s = await recordSource.officialGames(1);
  assert.deepEqual(
    s.map((x) => x.games.map((g) => g.win)),
    [[true, false, true], [true]],
  );
});

test('선수 id 와 무관하게 같은 예시를 돌려준다', async () => {
  assert.deepEqual(await recordSource.officialGames(1), await recordSource.officialGames(999));
});

test('평점은 모두 숫자이고 0~5 범위다', async () => {
  const s = await recordSource.officialGames(1);
  for (const g of s.flatMap((x) => x.games)) {
    assert.equal(typeof g.rating, 'number');
    assert.ok((g.rating as number) >= 0 && (g.rating as number) <= 5);
  }
});
