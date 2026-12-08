// e2e 목 API 서버 — 웹 서버가 `WARDING_API_HOST` 로 이 서버를 본다(`packages/api/src/client.ts`).
//
// 응답 출처 우선순위:
//   1) `routes.mjs` 의 핸들러 — 로그인이 필요한 엔드포인트·쓰기·상태가 있는 것(좋아요 토글 등)
//   2) `recorded/` — 실서버(api.nar.kr)에서 녹화한 공개 GET 응답(`E2E_MODE=record` 로 만든다)
//   3) 없으면 404 + `MISS` 로그 — 테스트가 어떤 엔드포인트가 비었는지 바로 알 수 있다.
//
// 인증: `Authorization: Bearer e2e-token` 만 로그인으로 본다. 그 외 토큰은 401.
// 쓰기 요청은 메모리에 쌓아 `GET /__e2e/requests` 로 돌려준다 — 테스트가 바디를 단언한다.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { handle, patchPlayerSubs, patchProfile, patchRecorded, patchWiki, resetState } from './routes.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const RECORDED = join(here, 'recorded');
const PORT = Number(process.env.E2E_API_PORT ?? 4200);
const MODE = process.env.E2E_MODE ?? 'replay'; // replay | record
const REAL = 'https://api.nar.kr';
export const TOKEN = 'e2e-token';

/** 요청 로그(쓰기만). */
let writes = [];
/** 읽기 요청 로그(경로·쿼리만, 상한 500) — 웹이 `utcOffset` 같은 쿼리를 올바르게 보내는지 보려고. */
let reads = [];
const misses = new Set();

/** `GET /api/x?b=2&a=1` → 파일 이름. 쿼리는 정렬해 순서에 흔들리지 않게 한다. */
export function keyOf(method, pathname, search) {
  // 날짜(`2026-11-25`·`2026-11`)는 `DATE` 로 눕힌다 — 웹 서버가 '오늘'을 기준으로 부르므로, 안 그러면
  // 녹화한 날이 지나는 순간 전부 누락이 된다. 대신 목은 어느 날짜를 물어도 녹화한 응답을 준다.
  const norm = (t) => t.replace(/\d{4}[-_]\d{2}([-_]\d{2})?/g, 'DATE');
  const q = [...new URLSearchParams(search).entries()].sort(([a], [b]) => (a < b ? -1 : 1));
  // `utcOffset`(기기 UTC 오프셋, 분)은 녹화본이 KST(540)로 찍혀 있어 어느 값으로 와도 같은 파일을 준다 —
  // 웹이 오프셋을 제대로 보내는지는 `/__e2e/reads` 로 따로 단언한다.
  const raw = `${method} ${norm(pathname)}?${q.map(([k, v]) => `${k}=${k === 'utcOffset' ? '540' : norm(v)}`).join('&')}`;
  const slug = raw.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 80);
  return `${slug}__${createHash('sha1').update(raw).digest('hex').slice(0, 8)}.json`;
}

/** 녹화본에서 개인 정보·토큰 성격의 키를 지운다. */
const SENSITIVE = /email|token|jwt|password|phone|secret/i;
function scrub(v) {
  if (Array.isArray(v)) return v.map(scrub);
  if (v && typeof v === 'object') {
    // 작성자 닉네임은 실제 사용자라 `사용자<id>` 로 바꾼다(글 내용은 공개 게시물이다).
    if ('memberId' in v && typeof v.nickname === 'string') v = { ...v, nickname: `사용자${v.memberId}` };
    return Object.fromEntries(Object.entries(v).filter(([k]) => !SENSITIVE.test(k)).map(([k, x]) => [k, scrub(x)]));
  }
  return v;
}

function send(res, status, body, headers = {}) {
  const text = body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
  res.end(text);
}

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const text = Buffer.concat(chunks).toString('utf8');
  if (text === '') return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${PORT}`);
  const method = req.method ?? 'GET';

  if (url.pathname === '/__e2e/requests') return send(res, 200, writes);
  if (url.pathname === '/__e2e/reads') return send(res, 200, reads);
  if (url.pathname === '/__e2e/misses') return send(res, 200, [...misses]);
  if (url.pathname === '/__e2e/reset') {
    writes = [];
    reads = [];
    resetState();
    return send(res, 200, { ok: true });
  }
  if (url.pathname === '/__e2e/profile' && method === 'POST') {
    patchProfile(await readBody(req));
    return send(res, 200, { ok: true });
  }
  if (url.pathname === '/__e2e/player-subs' && method === 'POST') {
    patchPlayerSubs(await readBody(req));
    return send(res, 200, { ok: true });
  }
  if (url.pathname === '/__e2e/wiki' && method === 'POST') {
    patchWiki(await readBody(req));
    return send(res, 200, { ok: true });
  }
  if (url.pathname === '/__e2e/health') return send(res, 200, { ok: true });

  const body = method === 'GET' || method === 'HEAD' ? undefined : await readBody(req);
  const auth = req.headers.authorization ?? '';
  const loggedIn = auth === `Bearer ${TOKEN}`;
  const hasBadToken = auth !== '' && !loggedIn;
  if (method === 'GET' && reads.length < 500) {
    reads.push({ path: url.pathname, query: Object.fromEntries(url.searchParams) });
  }
  if (method !== 'GET') {
    writes.push({ method, path: url.pathname, query: Object.fromEntries(url.searchParams), body, auth: loggedIn });
  }

  // 만료·위조 토큰은 어디서나 401 — 웹이 '로그인 필요' 로 떨어지는지 보는 테스트용이다.
  if (hasBadToken) return send(res, 401, { message: 'unauthorized' });

  const r = await handle({ method, path: url.pathname, query: url.searchParams, body, loggedIn });
  if (r) return send(res, r.status ?? 200, r.body, r.headers);

  if (method === 'GET') {
    const file = join(RECORDED, keyOf(method, url.pathname, url.search));
    if (existsSync(file)) return send(res, 200, patchRecorded(url.pathname, readFileSync(file, 'utf8'), loggedIn));
    // 녹화는 **토큰 없이** 공개 GET 만 한다 — 실서버에 e2e 토큰·개인 토큰을 보내지 않고, 응답에도
    // 개인 정보가 섞이지 않는다. 로그인이 필요한 엔드포인트는 routes.mjs 가 맡는다.
    if (MODE === 'record') {
      try {
        const real = await fetch(`${REAL}${url.pathname}${url.search}`, { headers: { Accept: 'application/json' } });
        const raw = await real.text();
        let text = raw;
        if (real.ok) {
          try {
            text = JSON.stringify(scrub(JSON.parse(raw)));
          } catch {
            /* JSON 이 아니면 그대로 */
          }
          mkdirSync(RECORDED, { recursive: true });
          writeFileSync(file, text);
        }
        return send(res, real.status, text);
      } catch (e) {
        return send(res, 502, { message: String(e) });
      }
    }
  }

  misses.add(`${method} ${url.pathname}${url.search}`);
  console.error(`[mock-api] MISS ${method} ${url.pathname}${url.search}`);
  return send(res, 404, { message: 'no fixture' });
});

server.listen(PORT, '127.0.0.1', () => console.log(`[mock-api] ${MODE} :${PORT}`));
