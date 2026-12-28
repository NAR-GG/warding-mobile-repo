import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';

import { SupportError, createSupportApi } from './api';

function stubFetch(status: number, body: unknown) {
  const fn = mock.fn(async () => new Response(JSON.stringify(body), { status }));
  mock.method(globalThis, 'fetch', fn);
  return fn;
}

describe('support api', () => {
  afterEach(() => mock.restoreAll());

  it('선수 검색은 base 뒤에 경로를 붙여 POST 하고 서버 응답을 그대로 돌려준다', async () => {
    const body = { players: [{ id: 7, name: 'Faker', accounts: [], summary: '요약' }], messages: [], escalate: false };
    const fn = stubFetch(200, body);
    const result = await createSupportApi('/ad-ai').searchPlayers('Faker');
    assert.deepEqual(result, body);
    const [url, init] = fn.mock.calls[0].arguments as unknown as [string, RequestInit];
    assert.equal(url, '/ad-ai/api/support/players');
    assert.equal(init.method, 'POST');
    assert.deepEqual(JSON.parse(init.body as string), { name: 'Faker' });
  });

  it('base 가 비어 있으면 호출하지 않고 unavailable 이다', async () => {
    const fn = stubFetch(200, {});
    await assert.rejects(() => createSupportApi('').ask('질문'), (error) => error instanceof SupportError && error.code === 'unavailable');
    assert.equal(fn.mock.callCount(), 0);
  });

  it('상태 코드를 오류 코드로 바꾼다', async () => {
    const api = createSupportApi('/ad-ai');
    for (const [status, code] of [[429, 'rate_limited'], [503, 'unavailable'], [502, 'failed'], [400, 'failed']] as const) {
      stubFetch(status, {});
      await assert.rejects(() => api.ask('질문'), (error) => error instanceof SupportError && error.code === code);
      mock.restoreAll();
    }
  });

  it('네트워크 오류는 failed 이다', async () => {
    mock.method(globalThis, 'fetch', async () => {
      throw new TypeError('network');
    });
    await assert.rejects(() => createSupportApi('/ad-ai').ask('질문'), (error) => error instanceof SupportError && error.code === 'failed');
  });
});
