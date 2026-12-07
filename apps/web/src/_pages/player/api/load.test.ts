import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'server-only') return { url: 'data:text/javascript,export{}', shortCircuit: true };
    return nextResolve(specifier, context);
  },
});

type Call = { url: string; headers: Record<string, string>; cache: string | undefined };

function installFetch(routes: Record<string, () => Response>): { calls: Call[]; restore: () => void } {
  const real = globalThis.fetch;
  const calls: Call[] = [];
  globalThis.fetch = (async (u: unknown, init?: RequestInit) => {
    const url = String(u);
    calls.push({ url, headers: (init?.headers ?? {}) as Record<string, string>, cache: init?.cache });
    const key = Object.keys(routes).find((k) => url.includes(k));
    if (key === undefined) throw new Error(`unrouted ${url}`);
    return (routes[key] as () => Response)();
  }) as typeof fetch;
  return { calls, restore: () => void (globalThis.fetch = real) };
}

const json = (body: unknown, status = 200) => () => new Response(JSON.stringify(body), { status });

const { loadStoryPlayers, loadStoryResult } = await import('./load');

const NOW = new Date('2026-12-07T00:00:00Z');

const subs = [
  { playerId: 1, playerName: 'Doran', playerImageUrl: 'a.png' },
  { playerId: 2, playerName: 'Faker', playerImageUrl: 'b.png' },
  { playerId: 3, playerName: 'Oner', playerImageUrl: 'c.png' },
];

test('토큰이 없으면 호출하지 않고 guest 와 빈 목록', async () => {
  const f = installFetch({});
  try {
    assert.deepEqual(await loadStoryResult(null, NOW), { players: [], status: 'guest' });
    assert.equal(f.calls.length, 0);
    assert.deepEqual(await loadStoryPlayers(null, NOW), []);
  } finally {
    f.restore();
  }
});

test('구독 목록과 솔랭 현황을 토큰·no-store 로 함께 부른다', async () => {
  const f = installFetch({
    'me/player-subscriptions': json(subs),
    'me/solo-rank': json({ live: [], finished: [] }),
  });
  try {
    await loadStoryResult('tok', NOW);
    assert.equal(f.calls.length, 2);
    for (const c of f.calls) {
      assert.equal(c.cache, 'no-store');
      assert.ok(Object.values(c.headers).some((v) => v.includes('tok')));
    }
  } finally {
    f.restore();
  }
});

test('솔랭 중 판정은 선수 id 로 하고, id 가 비면 이름으로 대조한다', async () => {
  const f = installFetch({
    'me/player-subscriptions': json(subs),
    'me/solo-rank': json({
      live: [
        { playerId: 1, playerName: 'Other' },
        { playerName: 'Oner' },
      ],
      finished: [],
    }),
  });
  try {
    const r = await loadStoryResult('tok', NOW);
    assert.equal(r.status, 'ok');
    assert.deepEqual(
      r.players.map((p) => [p.playerId, p.live]),
      [
        [1, true],
        [2, false],
        [3, true],
      ],
    );
    assert.deepEqual(r.players[1], { playerId: 2, playerName: 'Faker', playerImageUrl: 'b.png', live: false });
  } finally {
    f.restore();
  }
});

test('솔랭 현황이 실패하면 링만 없고 구독 줄은 그대로', async () => {
  const f = installFetch({
    'me/player-subscriptions': json(subs),
    'me/solo-rank': json({}, 500),
  });
  try {
    const r = await loadStoryResult('tok', NOW);
    assert.equal(r.status, 'ok');
    assert.equal(r.players.length, 3);
    assert.ok(r.players.every((p) => !p.live));
  } finally {
    f.restore();
  }
});

test('구독 목록이 401 이면 unauthorized, 403 도 같다', async () => {
  for (const status of [401, 403]) {
    const f = installFetch({
      'me/player-subscriptions': json({}, status),
      'me/solo-rank': json({ live: [{ playerId: 1, playerName: 'Doran' }], finished: [] }),
    });
    try {
      assert.deepEqual(await loadStoryResult('tok', NOW), { players: [], status: 'unauthorized' });
    } finally {
      f.restore();
    }
  }
});

test('구독 목록이 500 이거나 형식이 틀리면 failed 와 빈 목록', async () => {
  for (const sub of [json({}, 500), json({ not: 'array' })]) {
    const f = installFetch({ 'me/player-subscriptions': sub, 'me/solo-rank': json({ live: [], finished: [] }) });
    try {
      assert.deepEqual(await loadStoryResult('tok', NOW), { players: [], status: 'failed' });
    } finally {
      f.restore();
    }
  }
});

test('loadStoryPlayers 는 players 만 돌려준다', async () => {
  const f = installFetch({
    'me/player-subscriptions': json(subs.slice(0, 1)),
    'me/solo-rank': json({ live: [{ playerId: 1, playerName: 'x' }], finished: [] }),
  });
  try {
    assert.deepEqual(await loadStoryPlayers('tok', NOW), [
      { playerId: 1, playerName: 'Doran', playerImageUrl: 'a.png', live: true },
    ]);
  } finally {
    f.restore();
  }
});
