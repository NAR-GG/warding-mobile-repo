import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { applyDraft, blankParagraph, blankSection, isDirty, isEvidenceUrl, moveItem, toDraft } from './edit';
import { mockWikiSource } from './mock';
import type { WikiSection } from './types';

const opts = { summary: '', fallbackTitle: '새 섹션', fallbackSummary: '내용 수정' };
const load = async (): Promise<WikiSection[]> => (await mockWikiSource.load(1, { team: 'T1 · 탑' })).sections;

describe('applyDraft', () => {
  it('바뀐 것이 없으면 revision 이 null 이다', async () => {
    const before = await load();
    assert.equal(applyDraft(before, toDraft(before), opts).revision, null);
    assert.equal(isDirty(before, toDraft(before)), false);
  });

  it('문단 추가·수정은 바로 반영되고 삭제 검토가 붙지 않는다', async () => {
    const before = await load();
    const d = toDraft(before);
    const add = { ...blankParagraph(), text: '  새 문단  ' };
    d[2]!.paragraphs.push(add);
    d[1]!.paragraphs[0]!.text = '수정한 문장';
    const r = applyDraft(before, d, opts);
    assert.ok(r.revision);
    assert.equal(r.revision.pending, false);
    assert.equal(r.sections[2]!.paragraphs[0]!.text, '새 문단');
    assert.equal(r.sections[1]!.paragraphs[0]!.text, '수정한 문장');
    assert.equal(r.revision.summary, '내용 수정');
  });

  it('기존 문단을 지우면 삭제 검토 중으로 남는다(사라지지 않는다)', async () => {
    const before = await load();
    const d = toDraft(before);
    d[1]!.paragraphs[1]!.remove = true;
    const r = applyDraft(before, d, opts);
    assert.equal(r.sections[1]!.paragraphs.length, 2);
    assert.equal(r.sections[1]!.paragraphs[1]!.deleted, true);
    assert.equal(r.revision?.pending, true);
  });

  it('이번에 새로 만든 문단·섹션을 지우면 흔적 없이 사라진다', async () => {
    const before = await load();
    const d = toDraft(before);
    d[0]!.paragraphs.push({ ...blankParagraph(), text: '임시', remove: true });
    const s = blankSection();
    s.title = '임시 섹션';
    s.remove = true;
    d.push(s);
    assert.equal(applyDraft(before, d, opts).revision, null);
  });

  it('기존 문단을 비워서 저장하면 삭제가 아니라 원래 글을 지킨다', async () => {
    const before = await load();
    const d = toDraft(before);
    d[1]!.paragraphs[0]!.text = '   ';
    assert.equal(applyDraft(before, d, opts).revision, null);
  });

  it('기본 섹션은 삭제 표시를 해도 gone 이 되지 않는다', async () => {
    const before = await load();
    const d = toDraft(before);
    d[0]!.remove = true;
    const r = applyDraft(before, d, opts);
    assert.equal(r.sections[0]!.gone, false);
  });

  it('자유 섹션 삭제는 섹션 삭제 검토 중이 된다', async () => {
    const before = await load();
    const d = toDraft(before);
    d[3]!.remove = true;
    const r = applyDraft(before, d, opts);
    assert.equal(r.sections[3]!.gone, true);
    assert.equal(r.revision?.pending, true);
  });

  it('이미 검토 중인 문단은 다시 저장해도 그대로 검토 중이고 새 수정으로 치지 않는다', async () => {
    const before = await load();
    before[1]!.paragraphs[0]!.deleted = true;
    assert.equal(applyDraft(before, toDraft(before), opts).revision, null);
  });

  it('순서만 바꿔도 수정이다', async () => {
    const before = await load();
    const d = toDraft(before);
    d[0]!.paragraphs = moveItem(d[0]!.paragraphs, 0, 2);
    const r = applyDraft(before, d, opts);
    assert.ok(r.revision);
    assert.equal(r.sections[0]!.paragraphs[2]!.id, 'c1');
  });

  it('새 섹션은 제목이 비면 기본 제목, 요약은 입력값을 쓴다', async () => {
    const before = await load();
    const d = toDraft(before);
    const s = blankSection();
    s.paragraphs[0]!.text = '내용';
    d.push(s);
    const r = applyDraft(before, d, { ...opts, summary: ' 섹션 추가 ' });
    assert.equal(r.sections.at(-1)!.title, '새 섹션');
    assert.equal(r.revision?.summary, '섹션 추가');
  });
});

describe('toDraft', () => {
  it('비어 있는 기본 섹션에는 빈 문단 하나가 붙고 저장 때 버려진다', async () => {
    const before = await load();
    const d = toDraft(before);
    assert.equal(d[2]!.paragraphs.length, 1);
    assert.equal(applyDraft(before, d, opts).revision, null);
  });
});

describe('moveItem', () => {
  it('범위 밖이면 그대로, 안이면 옮긴다', () => {
    assert.deepEqual(moveItem([1, 2, 3], 0, 2), [2, 3, 1]);
    assert.deepEqual(moveItem([1, 2, 3], 0, 5), [1, 2, 3]);
  });
});

describe('isEvidenceUrl', () => {
  it('http(s) 주소만 받는다', () => {
    assert.equal(isEvidenceUrl('https://example.com/a'), true);
    assert.equal(isEvidenceUrl('example.com'), false);
    assert.equal(isEvidenceUrl('javascript:alert(1)'), false);
    assert.equal(isEvidenceUrl('https://a b.com'), false);
    assert.equal(isEvidenceUrl(''), false);
  });
});
