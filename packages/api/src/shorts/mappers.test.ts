// 쇼츠 매퍼 회귀 테스트 — fixture 는 실제 응답(`GET /api/story/videos`, 2026-11-24).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

import { toShortsPage } from './mappers';
import { shortsUrl, verticalThumbnailUrl } from './types';

const here = dirname(fileURLToPath(import.meta.url));
const fixture = JSON.parse(readFileSync(join(here, 'fixtures', 'page.json'), 'utf8'));

test('content 래퍼를 풀어 옮긴다', () => {
  const page = toShortsPage(fixture);
  assert.equal(page.videos.length, 3);
  assert.equal(page.last, false);
  const v = page.videos[0]!;
  assert.equal(typeof v.title, 'string');
  assert.equal(typeof v.viewCount, 'number');
  assert.ok(v.youtubeVideoId.length > 0);
  assert.equal(typeof v.channelName, 'string');
  assert.ok(v.channelName.length > 0);
});

test('주소: videoUrl 이 있으면 그대로, 없으면 shorts 주소를 만든다', () => {
  const v = toShortsPage(fixture).videos[0]!;
  assert.equal(shortsUrl(v), v.videoUrl);
  assert.equal(shortsUrl({ ...v, videoUrl: '' }), `https://www.youtube.com/shorts/${v.youtubeVideoId}`);
  assert.equal(shortsUrl({ ...v, videoUrl: '', youtubeVideoId: '' }), null);
});

test('세로 썸네일은 영상 ID 가 있을 때만', () => {
  const v = toShortsPage(fixture).videos[0]!;
  assert.match(verticalThumbnailUrl(v)!, /oardefault\.jpg$/);
  assert.equal(verticalThumbnailUrl({ ...v, youtubeVideoId: '' }), null);
});
