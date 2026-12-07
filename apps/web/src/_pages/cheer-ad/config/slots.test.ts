import test from 'node:test';
import assert from 'node:assert/strict';

import { discountedPrice, OPEN_DISCOUNT, SLOTS } from './slots';

test('오픈 할인율은 50% 다', () => {
  assert.equal(OPEN_DISCOUNT, 0.5);
});

test('상품은 스플래시·팝업·배너 순서이고 정가가 6만·4만·2만 원이다', () => {
  assert.deepEqual(
    SLOTS.map((s) => [s.nameKey, s.price]),
    [
      ['slotSplash', 60000],
      ['slotPopup', 40000],
      ['slotBanner', 20000],
    ],
  );
});

test('상품 이미지 경로는 각각 다르다', () => {
  assert.deepEqual(
    SLOTS.map((s) => s.image),
    ['/images/cheer-ad/splash.png', '/images/cheer-ad/popup.png', '/images/cheer-ad/banner.png'],
  );
});

test('할인가는 정가의 절반이다', () => {
  assert.deepEqual(SLOTS.map((s) => discountedPrice(s.price)), [30000, 20000, 10000]);
});

test('할인가는 원 단위로 반올림한다', () => {
  assert.equal(discountedPrice(0), 0);
  assert.equal(discountedPrice(1), 1);
  assert.equal(discountedPrice(3), 2);
  assert.equal(discountedPrice(5), 3);
  assert.equal(discountedPrice(9999), 5000);
});
