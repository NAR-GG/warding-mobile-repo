import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { ErrorEvent } from '@sentry/browser';

import { scrubEvent, stripQuery } from './scrub';

test('쿼리와 해시를 떼어 낸다', () => {
  assert.equal(stripQuery('https://warding.kr/match/1?token=abc#x'), 'https://warding.kr/match/1');
  assert.equal(stripQuery('https://warding.kr/home'), 'https://warding.kr/home');
});

test('이벤트에서 사용자·쿠키·헤더·쿼리를 지우고 주소의 쿼리를 뗀다', () => {
  const event = {
    type: undefined,
    user: { id: '1', email: 'a@b.c' },
    request: {
      url: 'https://warding.kr/mypage?x=1',
      cookies: { warding_jwt: 'secret' },
      headers: { Authorization: 'Bearer secret' },
      query_string: 'x=1',
    },
  } as ErrorEvent;
  const result = scrubEvent(event);
  assert.equal(result.user, undefined);
  assert.equal(result.request?.url, 'https://warding.kr/mypage');
  assert.equal(result.request?.cookies, undefined);
  assert.equal(result.request?.headers, undefined);
  assert.equal(result.request?.query_string, undefined);
});

test('요청 정보가 없으면 그대로 둔다', () => {
  const event = { type: undefined } as ErrorEvent;
  assert.deepEqual(scrubEvent(event), { type: undefined });
});
