import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'server-only') return { url: 'data:text/javascript,export{}', shortCircuit: true };
    return nextResolve(specifier, context);
  },
});

type Call = { url: string; revalidate: number | undefined };

function installFetch(routes: Record<string, () => Response>): { calls: Call[]; restore: () => void } {
  const real = globalThis.fetch;
  const calls: Call[] = [];
  globalThis.fetch = (async (u: unknown, init?: RequestInit & { next?: { revalidate?: number } }) => {
    const url = String(u);
    calls.push({ url, revalidate: init?.next?.revalidate });
    const key = Object.keys(routes).find((k) => url.includes(k));
    if (key === undefined) throw new Error(`unrouted ${url}`);
    return (routes[key] as () => Response)();
  }) as typeof fetch;
  return { calls, restore: () => void (globalThis.fetch = real) };
}

const json = (body: unknown, status = 200) => () => new Response(JSON.stringify(body), { status });

const { feedSource, sampleFanRating } = await import('./feedSource');

const detailBody = {
  gameId: 'g/1',
  ratingCount: 120,
  averageRating: 4.35,
  distribution: [{ rating: 5, count: 60, percentage: 50 }],
  reviews: [1, 2, 3, 4, 5].map((n) => ({ ratingId: n, nickname: `n${n}`, rating: 5, comment: `c${n}` })),
  totalElements: 77,
};

const recent = (ratings: unknown[]) => json({ ratings });

test('예시 데이터의 모양', () => {
  assert.equal(sampleFanRating.source, 'sample');
  assert.equal(sampleFanRating.detail, null);
  assert.equal(sampleFanRating.average, 4.2);
  assert.equal(sampleFanRating.scope, '월즈 3경기');
  assert.equal(sampleFanRating.voters, 1920);
  assert.equal(sampleFanRating.totalReviews, 214);
  assert.deepEqual(
    sampleFanRating.distribution.map((d) => d.rating),
    [5, 4, 3, 2, 1],
  );
  assert.equal(sampleFanRating.distribution.reduce((s, d) => s + d.count, 0), 1920);
  assert.equal(sampleFanRating.distribution.reduce((s, d) => s + d.percentage, 0), 100);
  assert.deepEqual(
    sampleFanRating.reviews.map((r) => [r.ratingId, r.rating, r.mine, r.nickname]),
    [
      [-1, 5, false, '팬'],
      [-2, 4, false, '팬'],
    ],
  );
});

test('최근 목록에 선수가 있으면 그 세트의 상세로 라이브 요약을 만든다', async () => {
  const f = installFetch({
    'ratings/recent': recent([{ playerId: 9, gameId: 'g/1', participantId: 4 }]),
    '/ratings?': json(detailBody),
  });
  try {
    const r = await feedSource.fanRating(9);
    assert.equal(r?.source, 'live');
    assert.equal(r?.average, 4.35);
    assert.equal(r?.scope, null);
    assert.equal(r?.voters, 120);
    assert.equal(r?.totalReviews, 77);
    assert.deepEqual(r?.detail, { gameId: 'g/1', participantId: 4 });
    assert.deepEqual(r?.distribution, [{ rating: 5, count: 60, percentage: 50 }]);
  } finally {
    f.restore();
  }
});

test('한줄평은 앞의 3개만 싣는다', async () => {
  const f = installFetch({
    'ratings/recent': recent([{ playerId: 9, gameId: 'g/1', participantId: 4 }]),
    '/ratings?': json(detailBody),
  });
  try {
    const r = await feedSource.fanRating(9);
    assert.deepEqual(
      r?.reviews.map((x) => x.ratingId),
      [1, 2, 3],
    );
  } finally {
    f.restore();
  }
});

test('호출 형태: 최근 50건 → 상세 3건, 둘 다 60초 재검증, gameId 는 인코딩', async () => {
  const f = installFetch({
    'ratings/recent': recent([{ playerId: 9, gameId: 'g/1', participantId: 4 }]),
    '/ratings?': json(detailBody),
  });
  try {
    await feedSource.fanRating(9);
    assert.equal(f.calls.length, 2);
    assert.ok(f.calls[0]?.url.endsWith('/mobile/ratings/recent?size=50'));
    assert.ok(f.calls[1]?.url.includes('/mobile/live/games/g%2F1/participants/4/ratings?page=0&size=3'));
    assert.deepEqual(
      f.calls.map((c) => c.revalidate),
      [60, 60],
    );
  } finally {
    f.restore();
  }
});

test('같은 선수가 여러 건이면 목록에서 먼저 나온 것(가장 최근)을 쓴다', async () => {
  const f = installFetch({
    'ratings/recent': recent([
      { playerId: 1, gameId: 'x', participantId: 1 },
      { playerId: 9, gameId: 'new', participantId: 7 },
      { playerId: 9, gameId: 'old', participantId: 8 },
    ]),
    '/ratings?': json(detailBody),
  });
  try {
    const r = await feedSource.fanRating(9);
    assert.deepEqual(r?.detail, { gameId: 'new', participantId: 7 });
    assert.ok(f.calls[1]?.url.includes('/games/new/participants/7/'));
  } finally {
    f.restore();
  }
});

test('gameId 나 participantId 가 빈 항목은 건너뛰고 다음 항목을 쓴다', async () => {
  const f = installFetch({
    'ratings/recent': recent([
      { playerId: 9, participantId: 1 },
      { playerId: 9, gameId: 'g2' },
      { playerId: 9, gameId: 'ok', participantId: 3 },
    ]),
    '/ratings?': json(detailBody),
  });
  try {
    const r = await feedSource.fanRating(9);
    assert.deepEqual(r?.detail, { gameId: 'ok', participantId: 3 });
  } finally {
    f.restore();
  }
});

test('participantId 가 0 이어도 값으로 본다', async () => {
  const f = installFetch({
    'ratings/recent': recent([{ playerId: 9, gameId: 'g', participantId: 0 }]),
    '/ratings?': json(detailBody),
  });
  try {
    assert.deepEqual((await feedSource.fanRating(9))?.detail, { gameId: 'g', participantId: 0 });
  } finally {
    f.restore();
  }
});

test('최근 목록에 선수가 없으면 예시, 상세는 부르지 않는다', async () => {
  const f = installFetch({ 'ratings/recent': recent([{ playerId: 1, gameId: 'g', participantId: 1 }]) });
  try {
    assert.equal(await feedSource.fanRating(9), sampleFanRating);
    assert.equal(f.calls.length, 1);
  } finally {
    f.restore();
  }
});

test('최근 목록이 비었거나 실패하면 예시', async () => {
  for (const r of [recent([]), json({}, 500), json({ ratings: 'x' })]) {
    const f = installFetch({ 'ratings/recent': r });
    try {
      assert.equal(await feedSource.fanRating(9), sampleFanRating);
    } finally {
      f.restore();
    }
  }
});

test('상세가 실패하면 예시', async () => {
  const f = installFetch({
    'ratings/recent': recent([{ playerId: 9, gameId: 'g', participantId: 1 }]),
    '/ratings?': json({}, 500),
  });
  try {
    assert.equal(await feedSource.fanRating(9), sampleFanRating);
  } finally {
    f.restore();
  }
});

test('평가 수가 0 이면 예시, 1 이면 라이브(경계)', async () => {
  for (const [count, source] of [
    [0, 'sample'],
    [1, 'live'],
  ] as const) {
    const f = installFetch({
      'ratings/recent': recent([{ playerId: 9, gameId: 'g', participantId: 1 }]),
      '/ratings?': json({ ...detailBody, ratingCount: count }),
    });
    try {
      assert.equal((await feedSource.fanRating(9))?.source, source);
    } finally {
      f.restore();
    }
  }
});

test('한줄평이 3개 미만이면 있는 만큼만', async () => {
  const f = installFetch({
    'ratings/recent': recent([{ playerId: 9, gameId: 'g', participantId: 1 }]),
    '/ratings?': json({ ...detailBody, reviews: detailBody.reviews.slice(0, 2) }),
  });
  try {
    assert.equal((await feedSource.fanRating(9))?.reviews.length, 2);
  } finally {
    f.restore();
  }
});
