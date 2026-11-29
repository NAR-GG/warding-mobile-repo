import test from 'node:test';
import assert from 'node:assert/strict';
import type { ShortsVideo } from 'warding-api';

import { shortsFeedRoute } from './shortsRoute';

const video: ShortsVideo = {
  videoId: 1,
  youtubeVideoId: 'abc',
  title: '제목',
  videoUrl: '',
  thumbnailUrl: 't',
  viewCount: 5,
  teamCode: 'T1',
  channelName: 'ch',
  channelProfileUrl: '',
};

test('팀 코드가 있으면 team 필터, 없으면 all', () => {
  const team = new URLSearchParams(shortsFeedRoute({ videos: [video], start: 0, teamCode: 'T1' }).slice('shorts?'.length));
  assert.equal(team.get('filter'), 'team');
  assert.equal(team.get('team'), 'T1');
  const all = new URLSearchParams(shortsFeedRoute({ videos: [video], start: 2, teamCode: '' }).slice('shorts?'.length));
  assert.equal(all.get('filter'), 'all');
  assert.equal(all.get('start'), '2');
});

test('data 는 키 이름을 Dart parseShortsData 와 맞춘다', () => {
  const q = new URLSearchParams(shortsFeedRoute({ videos: [video], start: 0, teamCode: 'T1' }).slice('shorts?'.length));
  const [first] = JSON.parse(q.get('data') ?? '[]') as Record<string, unknown>[];
  assert.deepEqual(Object.keys(first ?? {}), ['id', 'yt', 'title', 'url', 'thumb', 'channel', 'views', 'team', 'profile']);
});
