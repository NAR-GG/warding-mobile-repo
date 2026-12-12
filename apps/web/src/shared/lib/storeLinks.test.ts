import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ANDROID_URL, IOS_URL, pickStoreUrl } from './storeLinks';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const IPAD = 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

test('iPhone·iPad 는 App Store, Android 는 Play', () => {
  assert.equal(pickStoreUrl(IPHONE), IOS_URL);
  assert.equal(pickStoreUrl(IPAD), IOS_URL);
  assert.equal(pickStoreUrl(ANDROID), ANDROID_URL);
});

test('PC·UA 없음은 null(랜딩으로)', () => {
  assert.equal(pickStoreUrl(MAC), null);
  assert.equal(pickStoreUrl(WINDOWS), null);
  assert.equal(pickStoreUrl(null), null);
  assert.equal(pickStoreUrl(''), null);
});
