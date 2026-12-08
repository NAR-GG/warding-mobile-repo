import test from 'node:test';
import assert from 'node:assert/strict';

import type { ShortsVideo } from 'warding-api';

import { SHORTS_TEAM_FETCH_SIZE } from './rules';
import { shortsFeedRoute } from './shortsRoute';

const v = (n: number): ShortsVideo => ({
  videoId: n,
  youtubeVideoId: `yt${n}`,
  title: `제목 ${n} & "따옴표"`,
  videoUrl: `https://www.youtube.com/watch?v=yt${n}`,
  thumbnailUrl: 'https://i.ytimg.com/vi/x/hq.jpg',
  viewCount: 100 * n,
  teamCode: 'NS',
  channelName: 'NS RedForce',
  channelProfileUrl: 'https://yt3.ggpht.com/p',
});

test('쇼츠 피드 대상: 이름 + 쿼리로 목록·시작 위치·필터가 실린다', () => {
  const route = shortsFeedRoute({ videos: [v(1), v(2)], start: 1, team: true, teamCode: 'NS' });
  assert.ok(route.startsWith('shorts?'));
  const q = new URLSearchParams(route.slice('shorts?'.length));
  assert.equal(q.get('start'), '1');
  assert.equal(q.get('filter'), 'team');
  assert.equal(q.get('size'), String(SHORTS_TEAM_FETCH_SIZE));
  assert.equal(q.get('team'), 'NS');
  // 네이티브 `parseShortsData` 가 읽는 키 이름과 짝이다.
  const data = JSON.parse(q.get('data')!) as Record<string, unknown>[];
  assert.equal(data.length, 2);
  assert.deepEqual(Object.keys(data[0]!).sort(), [
    'channel',
    'id',
    'profile',
    'team',
    'thumb',
    'title',
    'url',
    'views',
    'yt',
  ]);
  assert.equal(data[0]!.title, '제목 1 & "따옴표"');
});

test('응원팀이 없으면 team 은 비고, 필터는 all', () => {
  const route = shortsFeedRoute({ videos: [v(1)], start: 0, team: false, teamCode: null });
  const q = new URLSearchParams(route.slice('shorts?'.length));
  assert.equal(q.get('team'), '');
  assert.equal(q.get('filter'), 'all');
});
