// 커뮤니티 매퍼 경계 테스트 — 뮤테이션 테스트에서 살아남은 분기(기본값 불리언·문자열, 오류 메시지)를 고정한다.
import assert from 'node:assert/strict';
import test from 'node:test';

import { parseBlocks, toAuthor, toComment, toCommentList, toPoll, toPostBlock, toPostDetail, toPostList, toPostSummary, toPostViewer } from './mappers';

const ALL_FALSE_VIEWER = { liked: false, scrapped: false, mine: false, blockedAuthor: false, notificationEnabled: false };

test('상세: 빈 객체는 전체 기본값 (viewer 는 전부 false)', () => {
  assert.deepEqual(toPostDetail({}), {
    id: 0, boardTeamId: null, boardTeamCode: null, title: '', body: '', bodyFormat: 'PLAIN', author: null,
    viewCount: 0, likeCount: 0, commentCount: 0, edited: false, createdAt: null,
    viewer: ALL_FALSE_VIEWER, images: [], poll: null,
  });
});

test('상세: 값이 있으면 모두 읽는다', () => {
  const p = toPostDetail({
    id: 5, boardTeamId: 2, boardTeamCode: 'GEN', title: 't', body: 'b', bodyFormat: 'BLOCKS',
    author: { memberId: 1, nickname: 'n', profileImageUrl: 'p', teamId: 3, teamCode: 'T1', teamImageUrl: 'i' },
    viewCount: 1, likeCount: 2, commentCount: 3, edited: true, createdAt: '2026-12-07T00:00:00Z',
    viewer: { liked: true, scrapped: true, mine: true, blockedAuthor: true, notificationEnabled: true },
    images: [{ id: 1, url: 'u' }, {}], poll: { id: 9 },
  });
  assert.equal(p.id, 5);
  assert.equal(p.boardTeamId, 2);
  assert.equal(p.boardTeamCode, 'GEN');
  assert.equal(p.bodyFormat, 'BLOCKS');
  assert.equal(p.edited, true);
  assert.deepEqual(p.author, { memberId: 1, nickname: 'n', profileImageUrl: 'p', teamId: 3, teamCode: 'T1', teamImageUrl: 'i' });
  assert.deepEqual(p.viewer, { liked: true, scrapped: true, mine: true, blockedAuthor: true, notificationEnabled: true });
  assert.deepEqual(p.images, [{ id: 1, url: 'u' }, { id: 0, url: '' }]);
  assert.equal(p.poll?.id, 9);
});

test('상세: 객체가 아니면 PostDetail 메시지로 던진다', () => {
  assert.throws(() => toPostDetail(null), { name: 'TypeError', message: /PostDetail/ });
});

test('작성자·뷰어·블록의 빈 객체 기본값', () => {
  assert.deepEqual(toAuthor({}), { memberId: 0, nickname: '', profileImageUrl: null, teamId: null, teamCode: null, teamImageUrl: null });
  assert.deepEqual(toPostViewer({}), ALL_FALSE_VIEWER);
  assert.deepEqual(toPostBlock({}), {
    type: '', text: null, style: null, url: null, title: null, description: null, imageUrl: null, siteName: null, provider: null,
  });
});

test('뷰어: 필드마다 독립적으로 읽는다', () => {
  for (const k of ['liked', 'scrapped', 'mine', 'blockedAuthor', 'notificationEnabled'] as const) {
    const v = toPostViewer({ [k]: true });
    for (const o of Object.keys(ALL_FALSE_VIEWER) as (keyof typeof ALL_FALSE_VIEWER)[]) assert.equal(v[o], o === k, `${k}/${o}`);
  }
});

test('투표: 빈 객체 기본값, 값이 있으면 읽는다(투표 수 0 은 값, 없으면 null)', () => {
  assert.deepEqual(toPoll({}), {
    id: 0, question: '', totalVotes: 0, resultsVisible: false, allowMultiple: false, closesAt: null, closed: false,
    myOptionIds: [], options: [],
  });
  const p = toPoll({
    id: 1, question: 'q', totalVotes: 3, resultsVisible: true, allowMultiple: true, closesAt: '2026-12-07T00:00:00Z', closed: true,
    myOptionIds: [1, 'x', 2], options: [{ id: 1, label: 'a', voteCount: 0 }, { id: 2 }],
  });
  assert.equal(p.question, 'q');
  assert.equal(p.resultsVisible, true);
  assert.equal(p.allowMultiple, true);
  assert.equal(p.closed, true);
  assert.deepEqual(p.myOptionIds, [1, 2]);
  assert.deepEqual(p.options, [{ id: 1, label: 'a', voteCount: 0 }, { id: 2, label: '', voteCount: null }]);
  assert.equal(p.closesAt?.toISOString(), '2026-12-07T00:00:00.000Z');
});

test('블록 본문: 빈·공백은 빈 목록, 배열이 아닌 JSON 도 빈 목록, 원소 중 객체만 남긴다', () => {
  // 공백 본문·빈 문자열은 JSON.parse 가 던져도 같은 결과(빈 목록)라 단락 분기는 동치 변이다.
  assert.deepEqual(parseBlocks(''), []);
  assert.deepEqual(parseBlocks('   \n'), []);
  assert.deepEqual(parseBlocks('{"a":1}'), []);
  assert.deepEqual(parseBlocks('[{"type":"text","text":"hi"},3,null]').map((b) => b.type), ['text']);
});

test('목록 항목: 빈 객체 기본값과 값 읽기', () => {
  assert.deepEqual(toPostSummary({}), {
    id: 0, boardTeamId: null, boardTeamCode: null, title: '', bodyPreview: '', author: null, viewCount: 0, likeCount: 0,
    commentCount: 0, edited: false, createdAt: null, thumbnailUrl: null, imageCount: 0, hasPoll: false,
  });
  const s = toPostSummary({ bodyPreview: 'pv', edited: true, hasPoll: true, imageCount: 2, thumbnailUrl: 't' });
  assert.equal(s.bodyPreview, 'pv');
  assert.equal(s.edited, true);
  assert.equal(s.hasPoll, true);
  assert.equal(s.imageCount, 2);
  assert.equal(s.thumbnailUrl, 't');
});

test('목록: 객체가 아니면 던지고, boardViewer 는 canWrite 기본 false·nextWritableAt 을 읽는다', () => {
  assert.throws(() => toPostList([]), { name: 'TypeError', message: /PostList/ });
  assert.equal(toPostList({}).boardViewer, null);
  assert.deepEqual(toPostList({ boardViewer: {} }).boardViewer, { canWrite: false, nextWritableAt: null });
  const v = toPostList({ boardViewer: { canWrite: true, nextWritableAt: '2026-12-07T00:00:00Z' } }).boardViewer;
  assert.equal(v?.canWrite, true);
  assert.equal(v?.nextWritableAt?.toISOString(), '2026-12-07T00:00:00.000Z');
});

test('댓글: 빈 객체 기본값, mine·edited·liked 를 독립적으로 읽는다', () => {
  assert.deepEqual(toComment({}), {
    id: 0, parentId: null, status: 'VISIBLE', body: null, author: null, mentionNickname: null, likeCount: 0,
    liked: false, mine: false, edited: false, createdAt: null,
  });
  const c = toComment({ mine: true });
  assert.equal(c.mine, true);
  assert.equal(c.edited, false);
  assert.equal(c.liked, false);
  const d = toComment({ edited: true, liked: true });
  assert.equal(d.edited, true);
  assert.equal(d.liked, true);
  assert.equal(d.mine, false);
  assert.equal(toComment({ status: 'HIDDEN' }).status, 'HIDDEN');
  assert.equal(toComment({ status: 'hidden' }).status, 'VISIBLE');
});

test('댓글 목록: 객체가 아니면 CommentList 메시지로 던진다', () => {
  assert.throws(() => toCommentList(null), { name: 'TypeError', message: /CommentList/ });
  assert.deepEqual(toCommentList({}), { comments: [], nextCursor: null });
});
