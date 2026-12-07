// 광고 매퍼 회귀 테스트 — fixture 는 Dart `Ad.fromJson` 모양으로 만든 것이다
// (`GET /api/ads` 실측 응답이 빈 배열이었다 — index.server.ts 주석 참고).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

import { adFor, toAds } from './mappers';

const here = dirname(fileURLToPath(import.meta.url));
const fixture = JSON.parse(readFileSync(join(here, 'fixtures', 'ads.json'), 'utf8'));

test('이미지가 없거나 모양이 틀린 항목은 건너뛴다', () => {
  const ads = toAds(fixture);
  assert.deepEqual(
    ads.map((a) => a.placement),
    ['home', 'popup'],
  );
});

test('linkUrl 이 없으면 null', () => {
  const ads = toAds(fixture);
  assert.equal(ads[0]!.linkUrl, 'https://example.com/landing');
  assert.equal(ads[1]!.linkUrl, null);
});

test('빈 배열은 광고 없음', () => {
  assert.deepEqual(toAds([]), []);
  assert.equal(adFor([], 'home'), null);
});

test('배열이 아니면 던진다', () => {
  assert.throws(() => toAds({}));
});

test('자리로 찾는다', () => {
  assert.equal(adFor(toAds(fixture), 'popup')?.imageUrl, 'https://example.com/popup.png');
  assert.equal(adFor(toAds(fixture), 'splash'), null);
});
