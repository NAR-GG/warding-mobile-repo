import assert from 'node:assert/strict';
import test from 'node:test';

import { embedProviderOf, youtubeVideoId } from './embed';

test('임베드 제공자를 도메인으로 판별한다(Dart embedProviderOf 와 같다)', () => {
  assert.equal(embedProviderOf('https://www.youtube.com/watch?v=abc'), 'youtube');
  assert.equal(embedProviderOf('https://youtu.be/abc'), 'youtube');
  assert.equal(embedProviderOf('https://chzzk.naver.com/live/1'), 'chzzk');
  assert.equal(embedProviderOf('https://ch.sooplive.co.kr/x'), 'soop');
  assert.equal(embedProviderOf('https://bj.afreecatv.com/x'), 'soop');
  assert.equal(embedProviderOf('https://x.com/a/status/1'), 'x');
  assert.equal(embedProviderOf('https://twitter.com/a'), 'x');
  assert.equal(embedProviderOf('https://example.com'), null);
  // 접미사만 겹치는 도메인은 임베드가 아니다.
  assert.equal(embedProviderOf('https://notyoutube.com'), null);
  assert.equal(embedProviderOf('not a url'), null);
});

test('유튜브 영상 id 를 꺼낸다', () => {
  assert.equal(youtubeVideoId('https://youtu.be/abc123'), 'abc123');
  assert.equal(youtubeVideoId('https://www.youtube.com/watch?v=xyz'), 'xyz');
  assert.equal(youtubeVideoId('https://www.youtube.com/shorts/s1'), 's1');
  assert.equal(youtubeVideoId('https://www.youtube.com/embed/e1'), 'e1');
  assert.equal(youtubeVideoId('https://www.youtube.com/'), null);
  assert.equal(youtubeVideoId('https://example.com/watch?v=1'), null);
});
