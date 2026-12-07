// 뮤테이션 테스트에서 살아남은 분기 — 정규식 앵커·헤딩 slice·인라인 경계·스트립 병합.
import assert from 'node:assert/strict';
import test from 'node:test';

import { parseInline, parseNoticeMarkdown } from './markdown';

test('이미지 줄: 앞뒤에 다른 글이 붙으면 이미지가 아니라 문단이다', () => {
  assert.equal(parseNoticeMarkdown('x ![a](u)')[0]?.kind, 'paragraph');
  assert.equal(parseNoticeMarkdown('![a](u) y')[0]?.kind, 'paragraph');
  assert.deepEqual(parseNoticeMarkdown('![a|120](u)')[0], { kind: 'image', url: 'u', alt: 'a', width: 120 });
  assert.deepEqual(parseNoticeMarkdown('![a](u)')[0], { kind: 'image', url: 'u', alt: 'a', width: null });
});

test('너비 접미사는 alt 끝의 `|숫자` 만 — 중간의 것은 alt 로 남긴다', () => {
  assert.deepEqual(parseNoticeMarkdown('![a|12x](u)')[0], { kind: 'image', url: 'u', alt: 'a|12x', width: null });
  assert.deepEqual(parseNoticeMarkdown('![a|12|34](u)')[0], { kind: 'image', url: 'u', alt: 'a|12', width: 34 });
});

test('제목은 접두사를 정확히 잘라낸다(공백 포함)', () => {
  assert.deepEqual(parseNoticeMarkdown('# 가')[0], { kind: 'heading', level: 1, text: '가' });
  assert.deepEqual(parseNoticeMarkdown('## 나')[0], { kind: 'heading', level: 2, text: '나' });
  assert.deepEqual(parseNoticeMarkdown('### 다')[0], { kind: 'heading', level: 3, text: '다' });
  assert.deepEqual(parseNoticeMarkdown('#공백없음')[0]?.kind, 'paragraph');
});

test('목록 항목은 `- ` 를 떼고 인라인을 해석한다', () => {
  assert.deepEqual(parseNoticeMarkdown('- **굵게** 끝')[0], {
    kind: 'listItem',
    spans: [{ kind: 'bold', text: '굵게' }, { kind: 'text', text: ' 끝' }],
  });
});

test('앞뒤 공백은 잘리고 공백뿐인 줄은 spacer', () => {
  assert.deepEqual(parseNoticeMarkdown('   ')[0], { kind: 'spacer' });
  assert.deepEqual(parseNoticeMarkdown('  # 제목  ')[0], { kind: 'heading', level: 1, text: '제목' });
  assert.deepEqual(parseNoticeMarkdown('  글  ')[0], { kind: 'paragraph', spans: [{ kind: 'text', text: '글' }] });
});

test('parseInline: 굵게/링크 앞뒤 텍스트와 경계', () => {
  assert.deepEqual(parseInline(''), []);
  assert.deepEqual(parseInline('plain'), [{ kind: 'text', text: 'plain' }]);
  assert.deepEqual(parseInline('a **b** c'), [
    { kind: 'text', text: 'a ' },
    { kind: 'bold', text: 'b' },
    { kind: 'text', text: ' c' },
  ]);
  assert.deepEqual(parseInline('**b**'), [{ kind: 'bold', text: 'b' }]);
  assert.deepEqual(parseInline('[x](http://u)tail'), [
    { kind: 'link', text: 'x', url: 'http://u' },
    { kind: 'text', text: 'tail' },
  ]);
  assert.deepEqual(parseInline('pre[x](u)'), [
    { kind: 'text', text: 'pre' },
    { kind: 'link', text: 'x', url: 'u' },
  ]);
  // `**` 만, `](` 만 있어도 각각 인라인 경로를 탄다.
  assert.deepEqual(parseInline('a ** b'), [{ kind: 'text', text: 'a ** b' }]);
  assert.deepEqual(parseInline('a ]( b'), [{ kind: 'text', text: 'a ]( b' }]);
  assert.deepEqual(parseInline('**a** and [l](u) **b**').map((s) => s.kind), ['bold', 'text', 'link', 'text', 'bold']);
});

test('스트립: 사이의 빈 줄·홀로 남은 `\\` 는 건너뛰고, 다른 줄을 만나면 거기서 끊는다', () => {
  const s = (n: number) => `![scroll:L${n}|${n * 10}](u${n})`;
  const b = parseNoticeMarkdown([s(1), '', '\\', s(2), '', '글'].join('\n'));
  assert.equal(b.length, 3); // strip, (건너뛴 빈 줄 뒤) spacer 없이? → 아래에서 확인
  assert.deepEqual(b[0], {
    kind: 'strip',
    items: [{ url: 'u1', label: 'L1', width: 10 }, { url: 'u2', label: 'L2', width: 20 }],
  });
  assert.equal(b[b.length - 1]?.kind, 'paragraph');
});

test('스트립: 일반 이미지가 끼면 끊고, 단독 scroll 이미지는 항목 1개 스트립, 너비 없으면 200', () => {
  const b = parseNoticeMarkdown('![scroll:A](a)\n![plain](p)\n![scroll:B|50](b)');
  assert.deepEqual(b[0], { kind: 'strip', items: [{ url: 'a', label: 'A', width: 200 }] });
  assert.equal(b[1]?.kind, 'image');
  assert.deepEqual(b[2], { kind: 'strip', items: [{ url: 'b', label: 'B', width: 50 }] });
});

test('스트립: 마지막 줄이 scroll 이미지여도 끝까지 읽는다(경계)', () => {
  const b = parseNoticeMarkdown('![scroll:A](a)\n![scroll:B](b)');
  assert.equal(b.length, 1);
  assert.equal(b[0]?.kind === 'strip' && b[0].items.length, 2);
});

test('이스케이프는 제목·목록·문단에서 풀린다', () => {
  assert.deepEqual(parseNoticeMarkdown('# a\\*b')[0], { kind: 'heading', level: 1, text: 'a*b' });
  assert.deepEqual(parseNoticeMarkdown('글\\_끝')[0], { kind: 'paragraph', spans: [{ kind: 'text', text: '글_끝' }] });
});
