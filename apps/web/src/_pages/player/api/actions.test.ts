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

type Call = { method: string; url: string; body: unknown; authorization: string | undefined; cache: string | undefined };

function installFetch(handler: (c: Call) => Response): { calls: Call[]; restore: () => void } {
  const real = globalThis.fetch;
  const calls: Call[] = [];
  globalThis.fetch = (async (u: unknown, init?: RequestInit) => {
    const headers = (init?.headers ?? {}) as Record<string, string>;
    const call: Call = {
      method: init?.method ?? 'GET',
      url: String(u),
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
      authorization: headers['Authorization'] ?? headers['authorization'],
      cache: init?.cache,
    };
    calls.push(call);
    return handler(call);
  }) as typeof fetch;
  return { calls, restore: () => void (globalThis.fetch = real) };
}

const status = (code: number) => new Response(code === 204 ? null : '{}', { status: code });

const { refreshDetailAction, setPlayerAlarmsAction, setSubscribedAction } = await import('./actions');

const DETAIL = { playerId: 7, playerName: 'Doran', role: 'TOP', subscribed: true };

test('refreshDetailAction: 잘못된 id 는 호출 없이 null', async () => {
  const f = installFetch(() => status(200));
  try {
    for (const bad of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 53, '3' as unknown as number]) {
      assert.equal(await refreshDetailAction(bad), null);
    }
    assert.equal(f.calls.length, 0);
  } finally {
    f.restore();
  }
});

test('refreshDetailAction: 토큰이 있으면 토큰·no-store 로 받는다', async () => {
  cookieStore.value = 'secret-token';
  const f = installFetch(() => new Response(JSON.stringify(DETAIL), { status: 200 }));
  try {
    const d = await refreshDetailAction(7);
    assert.equal(d?.playerId, 7);
    assert.equal(d?.playerName, 'Doran');
    assert.equal(f.calls.length, 1);
    assert.ok(f.calls[0]?.url.endsWith('/mobile/players/7'));
    assert.equal(f.calls[0]?.cache, 'no-store');
    assert.ok(f.calls[0]?.authorization?.includes('secret-token'));
  } finally {
    f.restore();
  }
});

test('refreshDetailAction: 토큰이 없으면 인증 헤더 없이 받는다', async () => {
  cookieStore.value = undefined;
  const f = installFetch(() => new Response(JSON.stringify(DETAIL), { status: 200 }));
  try {
    assert.equal((await refreshDetailAction(7))?.playerId, 7);
    assert.equal(f.calls[0]?.authorization, undefined);
    assert.equal(f.calls[0]?.cache, undefined);
  } finally {
    f.restore();
  }
});

test('refreshDetailAction: 공백 쿠키는 토큰 없음으로 본다', async () => {
  cookieStore.value = '   ';
  const f = installFetch(() => new Response(JSON.stringify(DETAIL), { status: 200 }));
  try {
    await refreshDetailAction(7);
    assert.equal(f.calls[0]?.authorization, undefined);
  } finally {
    f.restore();
  }
});

test('refreshDetailAction: 실패는 null', async () => {
  cookieStore.value = 'tok';
  for (const code of [401, 404, 500]) {
    const f = installFetch(() => status(code));
    try {
      assert.equal(await refreshDetailAction(7), null);
    } finally {
      f.restore();
    }
  }
});

test('setSubscribedAction: 잘못된 id 는 failed 이고 호출하지 않는다', async () => {
  cookieStore.value = 'tok';
  const f = installFetch(() => status(200));
  try {
    assert.deepEqual(await setSubscribedAction(0, true, true, false), { kind: 'failed' });
    assert.deepEqual(await setSubscribedAction(-3, false, true, false), { kind: 'failed' });
    assert.equal(f.calls.length, 0);
  } finally {
    f.restore();
  }
});

test('setSubscribedAction: 토큰이 없으면 unauthorized 이고 호출하지 않는다', async () => {
  cookieStore.value = undefined;
  const f = installFetch(() => status(200));
  try {
    assert.deepEqual(await setSubscribedAction(7, true, true, false), { kind: 'unauthorized' });
    assert.equal(f.calls.length, 0);
  } finally {
    f.restore();
  }
});

test('setSubscribedAction: 해제는 DELETE 한 번이고 204 도 ok', async () => {
  cookieStore.value = 'tok';
  const f = installFetch(() => status(204));
  try {
    assert.deepEqual(await setSubscribedAction(7, false, true, false), { kind: 'ok' });
    assert.equal(f.calls.length, 1);
    assert.equal(f.calls[0]?.method, 'DELETE');
    assert.ok(f.calls[0]?.url.endsWith('/mobile/me/player-subscriptions/7'));
    assert.ok(f.calls[0]?.authorization?.includes('tok'));
  } finally {
    f.restore();
  }
});

test('setSubscribedAction: 해제 실패는 401/403 이면 unauthorized, 그 밖엔 failed', async () => {
  cookieStore.value = 'tok';
  for (const [code, kind] of [
    [401, 'unauthorized'],
    [403, 'unauthorized'],
    [500, 'failed'],
    [404, 'failed'],
  ] as const) {
    const f = installFetch(() => status(code));
    try {
      assert.deepEqual(await setSubscribedAction(7, false, true, false), { kind });
    } finally {
      f.restore();
    }
  }
});

test('setSubscribedAction: 서버 기본값(시작 켜짐·종료 꺼짐)이면 구독만 하고 토글은 건드리지 않는다', async () => {
  cookieStore.value = 'tok';
  const f = installFetch(() => status(200));
  try {
    assert.deepEqual(await setSubscribedAction(7, true, true, false), { kind: 'ok' });
    assert.equal(f.calls.length, 1);
    assert.equal(f.calls[0]?.method, 'POST');
    assert.ok(f.calls[0]?.url.endsWith('/mobile/me/player-subscriptions'));
    assert.deepEqual(f.calls[0]?.body, { playerId: 7 });
  } finally {
    f.restore();
  }
});

test('setSubscribedAction: 시작이 꺼졌거나 종료가 켜졌으면 구독 뒤 토글을 PUT 으로 맞춘다', async () => {
  cookieStore.value = 'tok';
  for (const [start, end] of [
    [false, false],
    [true, true],
    [false, true],
  ] as const) {
    const f = installFetch(() => status(200));
    try {
      assert.deepEqual(await setSubscribedAction(7, true, start, end), { kind: 'ok' });
      assert.deepEqual(
        f.calls.map((c) => c.method),
        ['POST', 'PUT'],
      );
      assert.ok(f.calls[1]?.url.endsWith('/mobile/me/player-subscriptions/7'));
      assert.deepEqual(f.calls[1]?.body, { startEnabled: start, endEnabled: end });
    } finally {
      f.restore();
    }
  }
});

test('setSubscribedAction: 구독 자체가 실패하면 토글을 부르지 않고 그 실패를 돌려준다', async () => {
  cookieStore.value = 'tok';
  for (const [code, kind] of [
    [401, 'unauthorized'],
    [500, 'failed'],
  ] as const) {
    const f = installFetch(() => status(code));
    try {
      assert.deepEqual(await setSubscribedAction(7, true, false, true), { kind });
      assert.equal(f.calls.length, 1);
    } finally {
      f.restore();
    }
  }
});

test('setSubscribedAction: 구독은 됐고 토글만 실패하면 partial 이며 만료 여부를 따로 알린다', async () => {
  cookieStore.value = 'tok';
  for (const [code, unauthorized] of [
    [500, false],
    [401, true],
    [403, true],
  ] as const) {
    const f = installFetch((c) => (c.method === 'POST' ? status(200) : status(code)));
    try {
      assert.deepEqual(await setSubscribedAction(7, true, false, false), { kind: 'partial', unauthorized });
    } finally {
      f.restore();
    }
  }
});

test('setSubscribedAction: 구독 응답이 빈 본문(204)이어도 성공으로 본다', async () => {
  cookieStore.value = 'tok';
  const f = installFetch(() => status(204));
  try {
    assert.deepEqual(await setSubscribedAction(7, true, true, false), { kind: 'ok' });
  } finally {
    f.restore();
  }
});

test('setPlayerAlarmsAction: 잘못된 id 는 failed, 토큰 없음은 unauthorized, 둘 다 호출 없음', async () => {
  const f = installFetch(() => status(200));
  try {
    cookieStore.value = 'tok';
    assert.deepEqual(await setPlayerAlarmsAction(0, true, true), { kind: 'failed' });
    cookieStore.value = undefined;
    assert.deepEqual(await setPlayerAlarmsAction(7, true, true), { kind: 'unauthorized' });
    assert.equal(f.calls.length, 0);
  } finally {
    f.restore();
  }
});

test('setPlayerAlarmsAction: PUT 본문에 두 토글을 그대로 싣는다', async () => {
  cookieStore.value = 'tok';
  const f = installFetch(() => status(204));
  try {
    assert.deepEqual(await setPlayerAlarmsAction(7, false, true), { kind: 'ok' });
    assert.equal(f.calls.length, 1);
    assert.equal(f.calls[0]?.method, 'PUT');
    assert.deepEqual(f.calls[0]?.body, { startEnabled: false, endEnabled: true });
    assert.ok(f.calls[0]?.authorization?.includes('tok'));
  } finally {
    f.restore();
  }
});

test('setPlayerAlarmsAction: 실패 분류', async () => {
  cookieStore.value = 'tok';
  for (const [code, kind] of [
    [401, 'unauthorized'],
    [500, 'failed'],
  ] as const) {
    const f = installFetch(() => status(code));
    try {
      assert.deepEqual(await setPlayerAlarmsAction(7, true, false), { kind });
    } finally {
      f.restore();
    }
  }
});
