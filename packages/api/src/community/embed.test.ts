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

test('임베드 판별: 공백·대소문자·빈 호스트·서브도메인 경계', () => {
  assert.equal(embedProviderOf('  https://YOUTU.BE/abc  '), 'youtube');
  assert.equal(embedProviderOf('https://m.youtube.com/watch?v=1'), 'youtube');
  assert.equal(embedProviderOf('https://eviltwitter.com'), null);
  assert.equal(embedProviderOf('https://x.com.evil.com'), null);
  assert.equal(embedProviderOf('file:///tmp/a'), null); // 호스트가 빈 문자열
  assert.equal(embedProviderOf(''), null);
});

test('유튜브 id: 공백 trim·서브도메인·v 빈값·live 경로·세그먼트 부족·다른 prefix', () => {
  assert.equal(youtubeVideoId('  https://youtu.be/abc  '), 'abc');
  assert.equal(youtubeVideoId('https://www.youtu.be/abc'), 'abc');
  assert.equal(youtubeVideoId('https://notyoutu.be/abc'), null);
  assert.equal(youtubeVideoId('https://www.youtube.com/watch?v='), null);
  assert.equal(youtubeVideoId('https://www.youtube.com/watch?v=&x=1'), null);
  assert.equal(youtubeVideoId('https://www.youtube.com/live/L1'), 'L1');
  assert.equal(youtubeVideoId('https://www.youtube.com/shorts'), null);
  assert.equal(youtubeVideoId('https://www.youtube.com/channel/UC1'), null);
  assert.equal(youtubeVideoId('https://www.youtube.com/watch?v=q&list=1'), 'q');
  assert.equal(youtubeVideoId('https://youtu.be/'), null);
  assert.equal(youtubeVideoId('nope'), null);
});

test('유튜브 id: 이름만 비슷한 도메인은 id 를 내지 않는다 (embedProviderOf 와 같은 경계)', () => {
  assert.equal(youtubeVideoId('https://notyoutube.com/watch?v=abc'), null);
  assert.equal(youtubeVideoId('https://youtube.com.evil.com/watch?v=abc'), null);
  assert.equal(youtubeVideoId('https://youtube.com/watch?v=abc'), 'abc');
  assert.equal(youtubeVideoId('https://music.youtube.com/watch?v=abc'), 'abc');
});
