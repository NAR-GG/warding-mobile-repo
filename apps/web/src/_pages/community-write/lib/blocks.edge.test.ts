// blocks.ts 의 포커스·삽입·이동·투표 경계 — 뮤테이션에서 살아남은 분기를 고정한다.
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  type EditorBlock,
  insertMedia,
  imageBlock,
  isPollValid,
  linkBlock,
  moveBlock,
  newPollDraft,
  nextId,
  removeBlock,
  textBlock,
  toBodyJson,
  toNewPoll,
  toggleHeading,
  updateText,
} from './blocks';

const t = (text: string, heading = false) => textBlock(text, heading);

test('nextId: 호출마다 달라지고 증가한다', () => {
  const a = Number(nextId().slice(1));
  const b = Number(nextId().slice(1));
  assert.equal(b, a + 1);
});

test('textBlock 기본값: 빈 텍스트·제목 아님', () => {
  const b = textBlock();
  assert.equal(b.type === 'text' && b.text, '');
  assert.equal(b.type === 'text' && b.heading, false);
});

test('insertMedia: 미디어가 없으면 같은 배열과 focusId null', () => {
  const blocks = [t('a')];
  const r = insertMedia(blocks, [], blocks[0]!.id, 0);
  assert.equal(r.blocks, blocks);
  assert.equal(r.focusId, null);
});

test('insertMedia: 포커스 id 가 있는데 목록에 없으면 끝에 붙이고, 있으면 그 자리를 쪼갠다', () => {
  const a = t('hello');
  const img = imageBlock('u1');
  const missing = insertMedia([a], [img], 'nope', 2);
  assert.deepEqual(missing.blocks.map((b) => b.type), ['text', 'image', 'text']);
  assert.equal((missing.blocks[0] as { text: string }).text, 'hello');
  const split = insertMedia([a], [img], a.id, 2);
  assert.deepEqual(split.blocks.map((b) => (b.type === 'text' ? b.text : b.type)), ['he', 'image', 'llo']);
  assert.equal(split.focusId, split.blocks[2]!.id);
});

test('insertMedia: 포커스가 이미지 블록이면 끝 규칙을 쓴다(끝이 빈 텍스트면 그 앞에 끼운다)', () => {
  const i0 = imageBlock('x');
  const first = t('a');
  const empty = t('');
  const blocks = [first, i0, empty];
  const r = insertMedia(blocks, [imageBlock('n')], i0.id, 0);
  assert.deepEqual(r.blocks.map((b) => b.type), ['text', 'image', 'image', 'text']);
  assert.equal(r.focusId, empty.id);
  assert.equal(r.blocks[r.blocks.length - 1], empty);
});

test('insertMedia: 끝 텍스트가 비어 있지 않으면(공백만이면 비었다고 본다) 새 꼬리를 만든다', () => {
  const filled = t('내용');
  const r1 = insertMedia([filled], [imageBlock('n')], null, 0);
  assert.deepEqual(r1.blocks.map((b) => b.type), ['text', 'image', 'text']);
  assert.notEqual(r1.focusId, filled.id);
  const blank = t('   ');
  const r2 = insertMedia([blank], [imageBlock('n')], null, 0);
  assert.equal(r2.focusId, blank.id);
  assert.equal(r2.blocks.length, 3); // 앞에 빈 텍스트가 보강되고 [빈, 이미지, blank]
  // 끝이 이미지면 빈 텍스트 분기가 아니라 꼬리 추가
  const img = imageBlock('x');
  const r3 = insertMedia([t('a'), img], [imageBlock('n')], null, 0);
  assert.deepEqual(r3.blocks.map((b) => b.type), ['text', 'image', 'image', 'text']);
});

test('insertMedia: 끝 블록이 비어 있으면 그 앞에서 직전 블록은 그대로 보존된다', () => {
  const a = t('a');
  const empty = t('');
  const r = insertMedia([a, empty], [imageBlock('n')], null, 0);
  assert.deepEqual(r.blocks.map((b) => (b.type === 'text' ? `t:${b.text}` : b.type)), ['t:a', 'image', 't:']);
});

test('removeBlock: 해당 id 만 지우고(없는 id 는 그대로) 가장자리를 다시 맞춘다', () => {
  const a = t('a');
  const img = imageBlock('x');
  const b = t('b');
  const r = removeBlock([a, img, b], b.id);
  assert.deepEqual(r.map((x) => x.type), ['text', 'image', 'text']);
  assert.equal(r[0], a);
  assert.deepEqual(removeBlock([a, b], 'zzz').map((x) => x.id), [a.id, b.id]);
  assert.deepEqual(removeBlock([a, b], a.id).map((x) => x.id), [b.id]);
});

test('moveBlock: 없는 id 는 같은 배열, 인덱스 0 도 정상 이동, 경계 밖은 그대로', () => {
  const a = t('a');
  const b = t('b');
  const c = t('c');
  const blocks = [a, b, c];
  assert.equal(moveBlock(blocks, 'zzz', 1), blocks);
  assert.deepEqual(moveBlock(blocks, a.id, 1).map((x) => x.id), [b.id, a.id, c.id]); // i=0 이동
  assert.equal(moveBlock(blocks, a.id, -1), blocks);
  assert.equal(moveBlock(blocks, c.id, 1), blocks);
});

test('updateText: id 와 type 둘 다 맞을 때만 바꾸고 나머지는 같은 객체', () => {
  const a = t('a');
  const b = t('b');
  const img = imageBlock('u');
  const r = updateText([a, b, img], a.id, 'A');
  assert.equal((r[0] as { text: string }).text, 'A');
  assert.equal(r[1], b);
  assert.equal(r[2], img);
  assert.equal(updateText([img], img.id, 'x')[0], img); // 이미지에는 text 를 심지 않는다
});

test('toggleHeading: 해당 텍스트 블록만 토글하고 이미지·다른 블록은 그대로', () => {
  const a = t('a');
  const b = t('b');
  const img = imageBlock('u');
  const r = toggleHeading([a, b, img], a.id);
  assert.equal((r[0] as { heading: boolean }).heading, true);
  assert.equal(r[1], b);
  assert.equal(toggleHeading([img], img.id)[0], img);
  assert.equal((toggleHeading(r, a.id)[0] as { heading: boolean }).heading, false);
});

test('toBodyJson: 링크의 null 필드는 싣지 않고, 값이 있으면 싣는다', () => {
  const bare = JSON.parse(toBodyJson([linkBlock('https://x')]));
  assert.deepEqual(bare, [{ type: 'link', url: 'https://x' }]);
  const full = JSON.parse(
    toBodyJson([linkBlock('https://x', { title: 'T', description: 'D', imageUrl: 'I', siteName: 'S' })]),
  );
  assert.deepEqual(full, [{ type: 'link', url: 'https://x', title: 'T', description: 'D', imageUrl: 'I', siteName: 'S' }]);
  const partial = JSON.parse(toBodyJson([linkBlock('https://x', { description: 'D' })]));
  assert.deepEqual(partial, [{ type: 'link', url: 'https://x', description: 'D' }]);
  const img = JSON.parse(toBodyJson([linkBlock('https://x', { imageUrl: 'I' })]));
  assert.deepEqual(img, [{ type: 'link', url: 'https://x', imageUrl: 'I' }]);
  const site = JSON.parse(toBodyJson([linkBlock('https://x', { siteName: 'S' })]));
  assert.deepEqual(site, [{ type: 'link', url: 'https://x', siteName: 'S' }]);
});

test('새 투표 초안: 빈 질문, 빈 선택지 2개, 둘 다 꺼짐', () => {
  assert.deepEqual(newPollDraft(), { question: '', options: ['', ''], allowMultiple: false, alwaysShowResults: false });
});

test('isPollValid: 공백뿐인 선택지는 세지 않는다(2개 미만이면 거부)', () => {
  const base = { question: 'q', allowMultiple: false, alwaysShowResults: false };
  assert.equal(isPollValid(null), true);
  assert.equal(isPollValid({ ...base, options: ['a', '  '] }), false);
  assert.equal(isPollValid({ ...base, options: ['a', 'b'] }), true);
  assert.equal(isPollValid({ ...base, options: ['a', ' ', 'b'] }), true);
  assert.equal(isPollValid({ ...base, question: '  ', options: ['a', 'b'] }), false);
});

test('toNewPoll: 질문·선택지를 다듬고 빈 선택지는 버린다', () => {
  assert.deepEqual(
    toNewPoll({ question: ' q ', options: [' a ', '', 'b '], allowMultiple: true, alwaysShowResults: true }),
    { question: 'q', options: ['a', 'b'], allowMultiple: true, alwaysShowResults: true, closesHours: null },
  );
});

test('EditorBlock 타입 가드용 더미', () => {
  const b: EditorBlock = textBlock('x');
  assert.equal(b.type, 'text');
});
