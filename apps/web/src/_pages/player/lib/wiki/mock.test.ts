import assert from 'node:assert/strict';
import test from 'node:test';

import { localWikiWriter, mockOlderRevisions, mockWikiSource } from './mock';
import { INFO_FIELDS } from './types';

test('기본 정보 다섯 줄은 잠금 필드 순서와 같다', async () => {
  const d = await mockWikiSource.load(1, { team: 'T1' });
  assert.deepEqual(
    d.info.map((r) => r.field),
    [...INFO_FIELDS],
  );
});

test('소속은 호출하는 쪽이 넘긴 값, 없으면 null', async () => {
  assert.equal((await mockWikiSource.load(1, { team: 'T1' })).info[4]?.value, 'T1');
  assert.equal((await mockWikiSource.load(1, { team: null })).info[4]?.value, null);
});

test('출신지는 값이 없고 생년월일만 검토 중', async () => {
  const d = await mockWikiSource.load(1, { team: null });
  assert.equal(d.info.find((r) => r.field === 'hometown')?.value, null);
  assert.deepEqual(
    d.info.filter((r) => r.pending).map((r) => r.field),
    ['birth'],
  );
});

test('기본 섹션 3개는 지울 수 없고 닉네임 유래만 지울 수 있다', async () => {
  const d = await mockWikiSource.load(1, { team: null });
  assert.deepEqual(
    d.sections.map((s) => [s.id, s.base, s.gone]),
    [
      ['career', true, false],
      ['style', true, false],
      ['episode', true, false],
      ['nick', false, false],
    ],
  );
  assert.deepEqual(
    d.sections.map((s) => s.paragraphs.length),
    [5, 2, 0, 1],
  );
  assert.ok(d.sections.flatMap((s) => s.paragraphs).every((p) => !p.deleted));
});

test('호출마다 새 객체라 한쪽을 고쳐도 다음 호출에 새지 않는다', async () => {
  const a = await mockWikiSource.load(1, { team: null });
  (a.sections[0] as { title: string }).title = '바뀜';
  a.revisions.length = 0;
  const b = await mockWikiSource.load(1, { team: null });
  assert.equal(b.sections[0]?.title, '커리어');
  assert.equal(b.revisions.length, 4);
});

test('이력은 4건이 보이고 합계는 18, 마지막 편집은 첫 이력과 같다', async () => {
  const d = await mockWikiSource.load(1, { team: null });
  assert.equal(d.revisions.length, 4);
  assert.equal(d.revisionTotal, 18);
  assert.deepEqual(d.lastEdit, { nick: d.revisions[0]?.nick, minutesAgo: d.revisions[0]?.minutesAgo });
  assert.equal(d.editBlocked, false);
});

test('이력은 최신순(분 전 오름차순)이고 되돌려진 것은 r4 뿐', async () => {
  const d = await mockWikiSource.load(1, { team: null });
  const mins = d.revisions.map((r) => r.minutesAgo);
  assert.deepEqual(mins, [...mins].sort((x, y) => x - y));
  assert.deepEqual(
    d.revisions.filter((r) => r.reverted).map((r) => r.id),
    ['r4'],
  );
  assert.deepEqual(
    d.revisions.filter((r) => r.pending).map((r) => r.id),
    ['r1'],
  );
});

test('mockOlderRevisions: 처음부터 5개', () => {
  const r = mockOlderRevisions(0, 5);
  assert.deepEqual(
    r.map((x) => x.id),
    ['old-0', 'old-1', 'old-2', 'old-3', 'old-4'],
  );
  assert.deepEqual(
    r.map((x) => x.nick),
    ['위키요정', '정글차이', '도란팬', '서폿러버', '탑라이너'],
  );
});

test('mockOlderRevisions: 값 규칙(n=0,1,3)', () => {
  const r = mockOlderRevisions(0, 4);
  assert.deepEqual(
    r.map((x) => [x.added, x.removed, x.minutesAgo]),
    [
      [10, 4, 60 * 24 * 7],
      [13, 0, 60 * 24 * 10],
      [16, 0, 60 * 24 * 13],
      [19, 4, 60 * 24 * 16],
    ],
  );
  assert.deepEqual(
    r.map((x) => x.summary),
    ['커리어 · 문장 다듬음', '플레이스타일 · 오타 수정', '에피소드 · 내용 추가', '커리어 · 문장 다듬음'],
  );
  assert.ok(r.every((x) => !x.pending && !x.reverted && !x.mine && x.lines.length === 0));
});

test('mockOlderRevisions: 14개에서 잘린다(경계)', () => {
  assert.equal(mockOlderRevisions(0, 100).length, 14);
  assert.equal(mockOlderRevisions(10, 5).length, 4);
  assert.equal(mockOlderRevisions(13, 5).length, 1);
  assert.equal(mockOlderRevisions(13, 5)[0]?.id, 'old-13');
  assert.equal(mockOlderRevisions(14, 5).length, 0);
  assert.equal(mockOlderRevisions(20, 5).length, 0);
});

test('mockOlderRevisions: 0개·음수 개수는 빈 배열', () => {
  assert.deepEqual(mockOlderRevisions(0, 0), []);
  assert.deepEqual(mockOlderRevisions(0, -3), []);
});

test('mockOlderRevisions: 페이지를 이어 붙이면 id 가 겹치지 않는다', () => {
  const ids = [...mockOlderRevisions(0, 5), ...mockOlderRevisions(5, 5), ...mockOlderRevisions(10, 5)].map((r) => r.id);
  assert.equal(ids.length, 14);
  assert.equal(new Set(ids).size, 14);
});

test('localWikiWriter 는 아무것도 던지지 않고 undefined 로 끝난다', async () => {
  assert.equal(await localWikiWriter.saveEdit(1, { summary: 's', sections: [], added: 0, removed: 0, pending: false }), undefined);
  assert.equal(await localWikiWriter.requestInfoChange(1, { field: 'team', proposed: 'x', evidenceUrl: '', memo: '' }), undefined);
  assert.equal(await localWikiWriter.reportRevision(1, 'r1', 'reason'), undefined);
});
