// wiki/edit.ts 경계 — 임시 id·빈 문단/섹션 기본값·순서 이동 범위·저장 규칙의 분기.
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  applyDraft,
  blankParagraph,
  blankSection,
  isDirty,
  isEmptySection,
  isEvidenceUrl,
  moveItem,
  newId,
  toDraft,
} from './edit';
import type { DraftSection, WikiSection } from './types';

const opt = { summary: '', fallbackTitle: '새 섹션', fallbackSummary: '편집' };
const sec = (id: string, base: boolean, texts: string[], extra: Partial<WikiSection> = {}): WikiSection => ({
  id, title: id, base, gone: false, paragraphs: texts.map((t, i) => ({ id: `${id}-p${i}`, text: t, deleted: false })), ...extra,
});

test('newId: 접두어로 시작하고 호출마다 다르다', () => {
  const a = newId('p');
  const b = newId('p');
  assert.match(a, /^p-[0-9a-z]+-\d+$/);
  assert.notEqual(a, b);
  assert.ok(newId('s').startsWith('s-'));
});

test('blankParagraph·blankSection: 새로 만든(저장 전) 빈 값이다', () => {
  const p = blankParagraph();
  assert.ok(p.id.startsWith('p-'));
  assert.deepEqual({ ...p, id: '' }, { id: '', text: '', original: '', saved: false, locked: false, remove: false });
  const s = blankSection();
  assert.ok(s.id.startsWith('s-'));
  assert.equal(s.base, false);
  assert.equal(s.saved, false);
  assert.equal(s.locked, false);
  assert.equal(s.remove, false);
  assert.equal(s.paragraphs.length, 1);
});

test('toDraft: 비어 있는 기본 섹션에만 빈 문단을 둔다, 검토 중(gone·deleted)은 locked', () => {
  const d = toDraft([sec('b', true, []), sec('n', false, []), sec('f', true, ['x']), sec('g', false, ['y'], { gone: true })]);
  assert.equal(d[0]?.paragraphs.length, 1);
  assert.equal(d[1]?.paragraphs.length, 0);
  assert.equal(d[2]?.paragraphs.length, 1);
  assert.equal(d[2]?.paragraphs[0]?.text, 'x');
  assert.equal(d[3]?.locked, true);
  assert.equal(d[2]?.locked, false);
  assert.equal(d[2]?.paragraphs[0]?.saved, true);
  const del = toDraft([{ ...sec('z', false, ['q']), paragraphs: [{ id: 'p', text: 'q', deleted: true }] }]);
  assert.equal(del[0]?.paragraphs[0]?.locked, true);
});

test('moveItem: 범위 밖·같은 자리는 복사본 그대로, 앞뒤 끝으로는 이동', () => {
  const l = ['a', 'b', 'c'];
  for (const [f, t] of [[0, 0], [-1, 1], [1, -1], [3, 0], [0, 3], [5, 5]] as const) {
    const r = moveItem(l, f, t);
    assert.deepEqual(r, l, `${f}->${t}`);
    assert.notEqual(r, l);
  }
  assert.deepEqual(moveItem(l, 0, 2), ['b', 'c', 'a']);
  assert.deepEqual(moveItem(l, 2, 0), ['c', 'a', 'b']);
  assert.deepEqual(moveItem(l, 1, 0), ['b', 'a', 'c']);
  assert.deepEqual(moveItem(l, 0, 1), ['b', 'a', 'c']);
});

test('applyDraft: 바뀐 게 없으면 revision null 이고 사본을 돌려준다', () => {
  const before = [sec('b', true, ['x'])];
  const r = applyDraft(before, toDraft(before), opt);
  assert.equal(r.revision, null);
  assert.deepEqual(r.sections, before);
  assert.equal(isDirty(before, toDraft(before)), false);
});

test('applyDraft: 새 문단 추가 — add 줄·글자 수·요약 폴백(공백 요약도 폴백), 요약은 다듬는다', () => {
  const before = [sec('b', true, ['x'])];
  const d = toDraft(before);
  d[0]!.paragraphs.push({ ...blankParagraph(), text: '  새 글  ' });
  const r = applyDraft(before, d, opt);
  assert.deepEqual(r.revision?.lines, [{ kind: 'add', text: '새 글' }]);
  assert.equal(r.revision?.added, 3);
  assert.equal(r.revision?.removed, 0);
  assert.equal(r.revision?.summary, '편집');
  assert.equal(r.revision?.pending, false);
  assert.deepEqual(r.sections[0]?.paragraphs.at(-1), { id: d[0]!.paragraphs[1]!.id, text: '새 글', deleted: false });
  assert.equal(applyDraft(before, d, { ...opt, summary: '   ' }).revision?.summary, '편집');
  assert.equal(applyDraft(before, d, { ...opt, summary: '  내 요약 ' }).revision?.summary, '내 요약');
  assert.equal(isDirty(before, d), true);
});

test('applyDraft: 빈 새 문단·지운 새 문단은 흔적이 없다', () => {
  const before = [sec('b', true, ['x'])];
  const d = toDraft(before);
  d[0]!.paragraphs.push({ ...blankParagraph(), text: '   ' }, { ...blankParagraph(), text: 'tmp', remove: true });
  assert.equal(applyDraft(before, d, opt).revision, null);
});

test('applyDraft: 기존 문단 수정은 rm+add, 비우면 원문 유지, 같은 글이면 변화 없음', () => {
  const before = [sec('b', true, ['옛글'])];
  const d = toDraft(before);
  d[0]!.paragraphs[0]!.text = '새글';
  const r = applyDraft(before, d, opt);
  assert.deepEqual(r.revision?.lines, [{ kind: 'rm', text: '옛글' }, { kind: 'add', text: '새글' }]);
  assert.equal(r.revision?.added, 2);
  assert.equal(r.revision?.removed, 2);
  assert.equal(r.sections[0]?.paragraphs[0]?.text, '새글');
  d[0]!.paragraphs[0]!.text = '   ';
  assert.equal(applyDraft(before, d, opt).revision, null);
  d[0]!.paragraphs[0]!.text = '옛글';
  assert.equal(applyDraft(before, d, opt).revision, null);
});

test('applyDraft: 기존 문단 삭제는 검토 중(deleted)으로 남고 pending, 잠긴 문단은 건드리지 않는다', () => {
  const before = [sec('b', true, ['가', '나'])];
  const d = toDraft(before);
  d[0]!.paragraphs[0]!.remove = true;
  const r = applyDraft(before, d, opt);
  assert.equal(r.revision?.pending, true);
  assert.deepEqual(r.revision?.lines, [{ kind: 'rm', text: '가' }]);
  assert.equal(r.revision?.removed, 1);
  assert.equal(r.sections[0]?.paragraphs[0]?.deleted, true);
  const locked = toDraft([sec('b', true, ['가'])]);
  locked[0]!.paragraphs[0]!.locked = true;
  locked[0]!.paragraphs[0]!.text = '바꿈';
  const lr = applyDraft([sec('b', true, ['가'])], locked, opt);
  assert.equal(lr.revision?.pending ?? false, false);
});

test('applyDraft: 문단 순서만 바뀌어도 변경이다', () => {
  const before = [sec('b', true, ['가', '나'])];
  const d = toDraft(before);
  d[0]!.paragraphs = moveItem(d[0]!.paragraphs, 0, 1);
  const r = applyDraft(before, d, opt);
  assert.notEqual(r.revision, null);
  assert.deepEqual(r.revision?.lines, []);
  assert.equal(r.revision?.added, 0);
});

test('applyDraft: 새 섹션은 제목 폴백·add 줄, 지운 새 섹션은 버린다', () => {
  const before = [sec('b', true, ['x'])];
  const d: DraftSection[] = [...toDraft(before), blankSection()];
  d[1]!.paragraphs[0]!.text = '본문';
  const r = applyDraft(before, d, opt);
  assert.equal(r.sections[1]?.title, '새 섹션');
  assert.deepEqual(r.revision?.lines, [{ kind: 'add', text: '본문' }, { kind: 'add', text: '새 섹션' }]);
  d[1]!.title = '  제목 ';
  assert.equal(applyDraft(before, d, opt).sections[1]?.title, '제목');
  d[1]!.remove = true;
  assert.equal(applyDraft(before, d, opt).revision, null);
});

test('applyDraft: 저장된 섹션 삭제 — 기본 섹션은 못 지움(gone 아님), 일반 섹션은 gone+pending, 잠긴 섹션은 gone 유지', () => {
  const before = [sec('b', true, ['x']), sec('n', false, ['y'])];
  const d = toDraft(before);
  d[0]!.remove = true;
  const r0 = applyDraft(before, d, opt);
  assert.equal(r0.sections[0]?.gone, false);
  assert.equal(r0.revision?.pending ?? false, false);
  d[1]!.remove = true;
  const r1 = applyDraft(before, d, opt);
  assert.equal(r1.sections[1]?.gone, true);
  assert.equal(r1.revision?.pending, true);
  const lockedBefore = [sec('n', false, ['y'], { gone: true })];
  const ld = toDraft(lockedBefore);
  ld[0]!.remove = true;
  const lr = applyDraft(lockedBefore, ld, opt);
  assert.equal(lr.sections[0]?.gone, true);
  assert.equal(lr.revision?.pending ?? false, false);
  // 저장 전 섹션의 remove 는 gone 이 아니라 버림
  assert.equal(applyDraft(before, [...toDraft(before), { ...blankSection(), remove: true }], opt).revision?.pending ?? false, false);
});

test('isEmptySection / isEvidenceUrl', () => {
  assert.equal(isEmptySection(sec('a', false, [])), true);
  assert.equal(isEmptySection(sec('a', false, ['x'])), false);
  assert.equal(isEvidenceUrl('https://example.com/a'), true);
  assert.equal(isEvidenceUrl('http://example.com'), true);
  assert.equal(isEvidenceUrl('  https://example.com  '), true);
  assert.equal(isEvidenceUrl(''), false);
  assert.equal(isEvidenceUrl('   '), false);
  assert.equal(isEvidenceUrl('https://exa mple.com'), false);
  assert.equal(isEvidenceUrl('https://a.com b'), false);
  assert.equal(isEvidenceUrl('ftp://example.com'), false);
  assert.equal(isEvidenceUrl('javascript:alert(1)'), false);
  assert.equal(isEvidenceUrl('https://localhost'), false);
  assert.equal(isEvidenceUrl('example.com'), false);
});
