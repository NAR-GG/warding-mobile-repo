// 광고 매퍼 경계 테스트 — 뮤테이션 테스트에서 살아남은 분기를 고정한다.
import assert from 'node:assert/strict';
import test from 'node:test';

import { adFor, toAds } from './mappers';

test('빈 문자열 imageUrl 은 건너뛰고, placement 가 문자열이 아니어도 건너뛴다', () => {
  const r = toAds([
    { placement: 'home', imageUrl: '' },
    { placement: 3, imageUrl: 'a' },
    { imageUrl: 'a' },
    { placement: 'home' },
    { placement: 'popup', imageUrl: 'ok' },
  ]);
  assert.deepEqual(r, [{ placement: 'popup', imageUrl: 'ok', linkUrl: null }]);
});

test('linkUrl: 빈 문자열은 null, 값은 그대로, 문자열이 아니면 null', () => {
  const [a, b, c] = toAds([
    { placement: 'p', imageUrl: 'i', linkUrl: '' },
    { placement: 'p', imageUrl: 'i', linkUrl: 'https://x' },
    { placement: 'p', imageUrl: 'i', linkUrl: 5 },
  ]);
  assert.equal(a?.linkUrl, null);
  assert.equal(b?.linkUrl, 'https://x');
  assert.equal(c?.linkUrl, null);
});

test('배열이 아니면 TypeError 메시지를 담아 던진다', () => {
  assert.throws(() => toAds({}), { name: 'TypeError', message: /ads/ });
  assert.throws(() => toAds(null), TypeError);
});

test('adFor: 첫 일치를 돌려주고 없으면 null', () => {
  const ads = toAds([
    { placement: 'home', imageUrl: '1' },
    { placement: 'home', imageUrl: '2' },
  ]);
  assert.equal(adFor(ads, 'home')?.imageUrl, '1');
  assert.equal(adFor(ads, 'popup'), null);
  assert.equal(adFor([], 'home'), null);
});
