// HTTP 클라이언트 보강 테스트 — 뮤테이션 테스트에서 살아남은 분기들(204/205·빈 본문·
// 에러 본문·타임아웃·취소·메서드별 계약)을 고정한다. `--conditions=react-server` 필요(client.test.ts 참고).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { API_BASE_URL, API_HOST, DEFAULT_TIMEOUT_MS, deleteJson, getJson, postJson, postVoid, putJson } from './client';

type Seen = { method: string | undefined; accept: string | undefined; ct: string | undefined; body: string };

async function withServer(
  handler: (req: IncomingMessage, res: ServerResponse) => void,
  run: (base: string, seen: Seen[]) => Promise<void>,
): Promise<void> {
  const seen: Seen[] = [];
  const srv = createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      seen.push({ method: req.method, accept: req.headers.accept, ct: req.headers['content-type'], body });
      handler(req, res);
    });
  });
  await new Promise<void>((r) => srv.listen(0, () => r()));
  const { port } = srv.address() as { port: number };
  try {
    await run(`http://127.0.0.1:${port}`, seen);
  } finally {
    srv.closeAllConnections();
    srv.close();
  }
}

const status =
  (code: number, body = ''): ((q: IncomingMessage, s: ServerResponse) => void) =>
  (_q, s) => {
    s.writeHead(code);
    s.end(body);
  };

test('Accept: application/json 을 항상 보낸다', async () => {
  await withServer(status(200, '{"a":1}'), async (base, seen) => {
    await getJson(`${base}/x`, (j) => j);
    assert.equal(seen[0]?.accept, 'application/json');
  });
});

test('API_HOST: 환경변수가 없으면 운영, 있으면 그 값', () => {
  const run = (host: string | null) => {
    const env = { ...process.env };
    delete env.WARDING_API_HOST;
    if (host !== null) env.WARDING_API_HOST = host;
    return execFileSync(
      process.execPath,
      ['--import', 'tsx', '--conditions=react-server', '-e', "import('./src/client.ts').then(m=>console.log(m.API_HOST+'|'+m.API_BASE_URL))"],
      { env, cwd: fileURLToPath(new URL('..', import.meta.url)), encoding: 'utf8' },
    ).trim();
  };
  assert.equal(run(null), 'https://api.nar.kr|https://api.nar.kr/api');
  assert.equal(run('http://localhost:4200'), 'http://localhost:4200|http://localhost:4200/api');
  assert.equal(API_BASE_URL, `${API_HOST}/api`);
  assert.equal(DEFAULT_TIMEOUT_MS, 15_000);
});

test('204·205·빈 본문·공백 본문은 noData', async () => {
  for (const [code, body] of [
    [204, ''],
    [205, ''],
    [200, ''],
    [200, '  \n '],
  ] as const) {
    await withServer(status(code, body), async (base) => {
      const r = await getJson(`${base}/x`, (j) => j);
      assert.equal(r.ok, false, `${code}`);
      if (!r.ok) assert.equal(r.failure.kind, 'noData', `${code}`);
    });
  }
});

test('에러 본문은 cause 에 담고, 본문이 비면 cause 는 없다', async () => {
  await withServer(status(500, 'boom'), async (base) => {
    const r = await getJson(`${base}/x`, (j) => j);
    assert.ok(!r.ok);
    assert.deepEqual(r.failure, { kind: 'server', statusCode: 500, cause: 'boom' });
  });
  await withServer(status(502), async (base) => {
    const r = await getJson(`${base}/x`, (j) => j);
    assert.ok(!r.ok);
    assert.equal(r.failure.cause, undefined);
  });
  await withServer(status(403, 'no'), async (base) => {
    const r = await getJson(`${base}/x`, (j) => j);
    assert.ok(!r.ok);
    assert.equal(r.failure.kind, 'unauthorized');
  });
});

test('연결이 거부되면 network', async () => {
  const r = await getJson('http://127.0.0.1:1/x', (j) => j);
  assert.ok(!r.ok);
  assert.equal(r.failure.kind, 'network');
});

test('타임아웃은 network 다 — AbortSignal.timeout 은 TimeoutError 로 끊는다 (회귀)', async () => {
  await withServer(
    (_q, s) => setTimeout(() => s.end('{}'), 400),
    async (base) => {
      const r = await getJson(`${base}/slow`, (j) => j, { timeoutMs: 30 });
      assert.ok(!r.ok);
      assert.equal(r.failure.kind, 'network');
    },
  );
});

test('외부 signal 로 취소해도 network, 타임아웃이 넉넉하면 signal 이 이긴다', async () => {
  await withServer(
    (_q, s) => setTimeout(() => s.end('{}'), 3000),
    async (base) => {
      const c = new AbortController();
      setTimeout(() => c.abort(), 20);
      const t0 = Date.now();
      const r = await getJson(`${base}/slow`, (j) => j, { signal: c.signal, timeoutMs: 5000 });
      assert.ok(!r.ok);
      assert.equal(r.failure.kind, 'network');
      // 서버 응답(3초)을 기다렸다면 3초를 넘는다. 상한을 절반(1.5초)에 둬 느린 환경에서도 흔들리지 않게 한다.
      assert.ok(Date.now() - t0 < 1500, '서버 응답(3초)을 기다리지 않고 끊겨야 한다');
    },
  );
});

test('이미 취소된 signal 이면 요청이 서버에 닿지 않는다', async () => {
  await withServer(status(200, '{}'), async (base, seen) => {
    const r = await getJson(`${base}/x`, (j) => j, { signal: AbortSignal.abort() });
    assert.ok(!r.ok);
    assert.equal(seen.length, 0);
  });
});

test('postVoid·deleteJson: 204·빈 본문은 성공, 실패 상태는 실패로 남는다', async () => {
  await withServer(status(204), async (base, seen) => {
    assert.deepEqual(await postVoid(`${base}/read`, { body: { a: 1 } }), { ok: true, value: undefined });
    assert.equal(seen[0]?.method, 'POST');
    assert.equal(seen[0]?.body, '{"a":1}');
    assert.deepEqual(await deleteJson(`${base}/del`), { ok: true, value: undefined });
    assert.equal(seen[1]?.method, 'DELETE');
  });
  await withServer(status(200, '{"x":1}'), async (base) => {
    assert.equal((await postVoid(`${base}/x`)).ok, true);
  });
  await withServer(status(500, 'e'), async (base) => {
    for (const r of [await postVoid(`${base}/x`), await deleteJson(`${base}/x`)]) {
      assert.ok(!r.ok);
      assert.equal(r.failure.kind, 'server');
      assert.equal(r.failure.statusCode, 500);
    }
  });
  await withServer(status(401), async (base) => {
    const r = await deleteJson(`${base}/x`);
    assert.ok(!r.ok && r.failure.kind === 'unauthorized');
  });
});

test('putJson: PUT 으로 본문을 JSON 으로 보낸다', async () => {
  await withServer(status(200, '{"id":3}'), async (base, seen) => {
    const r = await putJson(`${base}/r`, (j) => j, { body: { score: 5 } });
    assert.deepEqual(r, { ok: true, value: { id: 3 } });
    assert.equal(seen[0]?.method, 'PUT');
    assert.equal(seen[0]?.ct, 'application/json');
    assert.equal(seen[0]?.body, '{"score":5}');
  });
});

test('본문이 falsy(0·false·"") 여도 보낸다 — undefined 만 "본문 없음" 이다', async () => {
  await withServer(status(200, '{}'), async (base, seen) => {
    await postJson(`${base}/x`, (j) => j, { body: 0 });
    await postJson(`${base}/x`, (j) => j, { body: false });
    assert.equal(seen[0]?.body, '0');
    assert.equal(seen[1]?.body, 'false');
    assert.equal(seen[0]?.ct, 'application/json');
  });
});

test('cache·revalidate 는 있을 때만 fetch 옵션에 실린다', async () => {
  const real = globalThis.fetch;
  const calls: RequestInit[] = [];
  globalThis.fetch = (async (_u: unknown, init?: RequestInit) => {
    calls.push(init ?? {});
    return new Response('{"a":1}', { status: 200 });
  }) as typeof fetch;
  try {
    await getJson('http://x/a', (j) => j);
    await getJson('http://x/b', (j) => j, { cache: 'no-store' });
    await getJson('http://x/c', (j) => j, { revalidate: 0 });
    await getJson('http://x/d', (j) => j, { revalidate: 60 });
  } finally {
    globalThis.fetch = real;
  }
  assert.equal('cache' in (calls[0] ?? {}), false);
  assert.equal('next' in (calls[0] ?? {}), false);
  assert.equal('body' in (calls[0] ?? {}), false);
  assert.equal(calls[1]?.cache, 'no-store');
  assert.deepEqual((calls[2] as { next?: unknown }).next, { revalidate: 0 });
  assert.deepEqual((calls[3] as { next?: unknown }).next, { revalidate: 60 });
});

test('토큰을 들고 가는 GET 은 기본 no-store 이고 revalidate 는 버린다', async () => {
  const real = globalThis.fetch;
  const calls: RequestInit[] = [];
  globalThis.fetch = (async (_u: unknown, init?: RequestInit) => {
    calls.push(init ?? {});
    return new Response('{"a":1}', { status: 200 });
  }) as typeof fetch;
  try {
    await getJson('http://x/a', (j) => j, { token: 't' });
    await getJson('http://x/b', (j) => j, { token: 't', revalidate: 60 });
    await getJson('http://x/c', (j) => j, { token: 't', cache: 'force-cache' });
    await getJson('http://x/d', (j) => j, { token: null, revalidate: 60 });
    await getJson('http://x/e', (j) => j, { token: '', revalidate: 60 });
    await postJson('http://x/f', (j) => j, { token: 't' });
  } finally {
    globalThis.fetch = real;
  }
  assert.equal(calls[0]?.cache, 'no-store');
  assert.equal(calls[1]?.cache, 'no-store');
  assert.equal('next' in (calls[1] ?? {}), false);
  assert.equal(calls[2]?.cache, 'force-cache');
  assert.deepEqual((calls[3] as { next?: unknown }).next, { revalidate: 60 });
  assert.equal('cache' in (calls[3] ?? {}), false);
  assert.deepEqual((calls[4] as { next?: unknown }).next, { revalidate: 60 });
  assert.equal('cache' in (calls[5] ?? {}), false);
});

test('abort 신호는 signal 을 안 줘도 항상 붙는다(타임아웃)', async () => {
  const real = globalThis.fetch;
  let sig: AbortSignal | null | undefined;
  globalThis.fetch = (async (_u: unknown, init?: RequestInit) => {
    sig = init?.signal;
    return new Response('{}', { status: 200 });
  }) as typeof fetch;
  try {
    await getJson('http://x/a', (j) => j);
  } finally {
    globalThis.fetch = real;
  }
  assert.ok(sig instanceof AbortSignal);
  const c = new AbortController();
  globalThis.fetch = (async (_u: unknown, init?: RequestInit) => {
    sig = init?.signal;
    return new Response('{}', { status: 200 });
  }) as typeof fetch;
  try {
    await getJson('http://x/a', (j) => j, { signal: c.signal });
    assert.equal(sig?.aborted, false);
    c.abort();
    assert.equal(sig?.aborted, true, '외부 signal 이 합쳐져 있어야 한다');
  } finally {
    globalThis.fetch = real;
  }
});
