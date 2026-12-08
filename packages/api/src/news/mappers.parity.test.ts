import test from 'node:test';
import assert from 'node:assert/strict';

import { toNewsArticles } from './mappers';

test('Dart api_sources_test — 제목·언론사·시각·썸네일 유무를 매핑한다(KST 오프셋 없는 시각)', () => {
  const now = new Date('2026-09-25T21:30:00+09:00');
  const list = toNewsArticles([
    {
      id: 1,
      title: 'T1, 플레이오프 진출 확정',
      officeName: '포모스',
      thumbnail: 'https://img/1.jpg',
      postUrl: 'https://n.news.naver.com/1',
      createdAt: '2026-09-25T20:50:00',
    },
    { id: 2, title: '썸네일 없는 기사', officeName: '인벤', thumbnail: null, createdAt: '2026-09-25T18:30:00' },
  ]);
  const minutesAgo = (d: Date | null) => Math.floor((now.getTime() - d!.getTime()) / 60_000);

  assert.deepEqual(list.map((a) => a.title), ['T1, 플레이오프 진출 확정', '썸네일 없는 기사']);
  assert.equal(list[0]!.office, '포모스');
  assert.equal(minutesAgo(list[0]!.createdAt), 40);
  assert.equal(list[0]!.thumbnailUrl, 'https://img/1.jpg');
  assert.equal(list[0]!.postUrl, 'https://n.news.naver.com/1');
  assert.equal(minutesAgo(list[1]!.createdAt), 180);
  assert.equal(list[1]!.thumbnailUrl, null);
  assert.equal(list[1]!.postUrl, null);
});
