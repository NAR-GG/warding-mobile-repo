import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

const cookieStore: { value: string | undefined } = { value: undefined };
(globalThis as { __cookieStore?: typeof cookieStore }).__cookieStore = cookieStore;

const HEADERS_STUB =
  'data:text/javascript,' +
  encodeURIComponent(
    'export const cookies = async () => ({ get: () => { const v = globalThis.__cookieStore.value; return v === undefined ? undefined : { value: v }; } }); export const headers = async () => new Headers();',
  );

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'server-only') return { url: 'data:text/javascript,export{}', shortCircuit: true };
    if (specifier === 'next/headers') return { url: HEADERS_STUB, shortCircuit: true };
    return nextResolve(specifier, context);
  },
});

type Call = { url: string; authorization: string | undefined; cache: string | undefined };

function installFetch(routes: Record<string, () => Response>): { calls: Call[]; restore: () => void } {
  const real = globalThis.fetch;
  const calls: Call[] = [];
  globalThis.fetch = (async (u: unknown, init?: RequestInit) => {
    const url = String(u);
    const headers = (init?.headers ?? {}) as Record<string, string>;
    calls.push({ url, authorization: headers['Authorization'] ?? headers['authorization'], cache: init?.cache });
    const key = Object.keys(routes).find((k) => url.includes(k));
    if (key === undefined) throw new Error(`unrouted ${url}`);
    return (routes[key] as () => Response)();
  }) as typeof fetch;
  return { calls, restore: () => void (globalThis.fetch = real) };
}

const json = (body: unknown, status = 200) => () => new Response(JSON.stringify(body), { status });

const { loadMyPlayers } = await import('./load');

const NOW = new Date('2026-12-07T00:00:00Z');
const subs = [{ playerId: 1, playerName: 'Doran', teamCode: 'HLE' }];
const solo = { live: [{ playerId: 1, playerName: 'Doran', championName: 'Gnar' }], finished: [] };

test('토큰이 없으면 호출 없이 빈 값', async () => {
  cookieStore.value = undefined;
  const f = installFetch({});
  try {
    assert.deepEqual(await loadMyPlayers(NOW), { players: [], solo: null, status: 'guest' });
    assert.equal(f.calls.length, 0);
  } finally {
    f.restore();
  }
});

test('공백 쿠키도 비회원으로 본다', async () => {
  cookieStore.value = '  ';
  const f = installFetch({});
  try {
    assert.deepEqual(await loadMyPlayers(NOW), { players: [], solo: null, status: 'guest' });
    assert.equal(f.calls.length, 0);
  } finally {
    f.restore();
  }
});

test('로그인이면 두 API 를 토큰·no-store 로 부르고 값을 돌려준다', async () => {
  cookieStore.value = 'tok';
  const f = installFetch({ 'me/player-subscriptions': json(subs), 'me/solo-rank': json(solo) });
  try {
    const r = await loadMyPlayers(NOW);
    assert.equal(r.players.length, 1);
    assert.equal(r.players[0]?.playerName, 'Doran');
    assert.equal(r.players[0]?.teamCode, 'HLE');
    assert.equal(r.solo?.live.length, 1);
    assert.equal(r.solo?.live[0]?.champion, 'Gnar');
    assert.equal(r.status, 'ok');
    assert.equal(f.calls.length, 2);
    for (const c of f.calls) {
      assert.equal(c.cache, 'no-store');
      assert.ok(c.authorization?.includes('tok'));
    }
  } finally {
    f.restore();
  }
});

test('구독 조회가 실패하면 players 만 비고 solo 는 남는다', async () => {
  cookieStore.value = 'tok';
  const f = installFetch({ 'me/player-subscriptions': json({}, 500), 'me/solo-rank': json(solo) });
  try {
    const r = await loadMyPlayers(NOW);
    assert.deepEqual(r.players, []);
    assert.equal(r.solo?.live.length, 1);
  } finally {
    f.restore();
  }
});

test('솔랭 조회가 실패하면 solo 만 null 이고 players 는 남는다', async () => {
  cookieStore.value = 'tok';
  const f = installFetch({ 'me/player-subscriptions': json(subs), 'me/solo-rank': json({}, 401) });
  try {
    const r = await loadMyPlayers(NOW);
    assert.equal(r.players.length, 1);
    assert.equal(r.solo, null);
    assert.equal(r.status, 'unauthorized');
  } finally {
    f.restore();
  }
});

test('둘 다 실패하면 빈 값', async () => {
  cookieStore.value = 'tok';
  const f = installFetch({ 'me/player-subscriptions': json({}, 500), 'me/solo-rank': json({}, 500) });
  try {
    assert.deepEqual(await loadMyPlayers(NOW), { players: [], solo: null, status: 'ok' });
  } finally {
    f.restore();
  }
});
