import assert from 'node:assert/strict';
import test from 'node:test';

import type { PlayerWiki, PlayerWikiRevision, PlayerWikiRevisionDetail, PlayerWikiSection } from 'warding-api';

import {
  INFO_API_FIELD,
  formatBirthDate,
  isReverted,
  minutesSince,
  toDiffLines,
  toRevision,
  toSaveSections,
  toWikiData,
  withOwnRevision,
  wikiTeamLabel,
} from './fromApi';
import { INFO_FIELDS, type WikiSection } from './types';

const NOW = new Date('2026-12-08T12:00:00Z');

const sec = (id: string, paragraphs: [string, string, boolean?][], over: Partial<PlayerWikiSection> = {}): PlayerWikiSection => ({
  id,
  title: id,
  basic: false,
  pendingDelete: false,
  paragraphs: paragraphs.map(([pid, text, del]) => ({ id: pid, text, pendingDelete: del ?? false })),
  ...over,
});

const wiki = (over: Partial<PlayerWiki> = {}): PlayerWiki => ({
  playerId: 339,
  info: { realName: null, birthDate: '2000-07-22', nationality: '대한민국', birthplace: null, teamName: 'Karmine Corp', role: 'Top' },
  pendingInfoFields: ['BIRTH_DATE'],
  version: 4,
  sections: [sec('career', [['p1', '2025 – T1']], { basic: true, title: '커리어' })],
  revisionCount: 11,
  editBlocked: false,
  ...over,
});

const rev = (over: Partial<PlayerWikiRevision> = {}): PlayerWikiRevision => ({
  id: 3,
  memberId: 11,
  memberName: '탑신병자',
  kind: 'EDIT',
  summary: '한타 서술 구체화',
  sectionTitles: ['플레이스타일'],
  addedChars: 42,
  removedChars: 18,
  pendingDeletes: 0,
  status: 'ACTIVE',
  reportedByMe: false,
  createdAt: new Date('2026-12-08T10:00:00Z'),
  ...over,
});

test('필드 매핑: 화면 5필드가 모두 서버 항목으로 옮겨지고 서로 겹치지 않는다', () => {
  assert.deepEqual(Object.keys(INFO_API_FIELD), [...INFO_FIELDS]);
  assert.deepEqual(Object.values(INFO_API_FIELD), ['REAL_NAME', 'BIRTH_DATE', 'NATIONALITY', 'BIRTHPLACE', 'TEAM']);
});

test('N분 전: 정확히 분 단위 내림, 시각을 모르거나 미래면 0', () => {
  assert.equal(minutesSince(new Date('2026-12-08T10:00:00Z'), NOW), 120);
  assert.equal(minutesSince(new Date('2026-12-08T11:59:31Z'), NOW), 0);
  assert.equal(minutesSince(new Date('2026-12-08T11:58:59Z'), NOW), 1);
  assert.equal(minutesSince(new Date('2026-12-08T12:05:00Z'), NOW), 0);
  assert.equal(minutesSince(null, NOW), 0);
});

test('생년월일 표기: 하이픈을 점으로, 형식이 다르면 그대로', () => {
  assert.equal(formatBirthDate('2000-07-22'), '2000.07.22');
  assert.equal(formatBirthDate('2000-7-2'), '2000-7-2');
  assert.equal(formatBirthDate(null), null);
});

test('소속 한 줄: 팀·포지션을 점으로 잇고, 하나만 있어도, 둘 다 없으면 null', () => {
  const pos = (r: string) => (r === 'Top' ? '탑' : r);
  const base = { realName: null, birthDate: null, nationality: null, birthplace: null };
  assert.equal(wikiTeamLabel({ ...base, teamName: 'T1', role: 'Top' }, pos), 'T1 · 탑');
  assert.equal(wikiTeamLabel({ ...base, teamName: 'T1', role: null }, pos), 'T1');
  assert.equal(wikiTeamLabel({ ...base, teamName: null, role: 'Top' }, pos), '탑');
  assert.equal(wikiTeamLabel({ ...base, teamName: null, role: null }, pos), null);
});

test('이력: 구간 제목+요약, 삭제 요청이 있으면 pending, status REVERTED 만 되돌려짐', () => {
  const r = toRevision(rev({ pendingDeletes: 2 }), NOW);
  assert.equal(r.id, '3');
  assert.equal(r.nick, '탑신병자');
  assert.equal(r.minutesAgo, 120);
  assert.equal(r.summary, '플레이스타일 · 한타 서술 구체화');
  assert.deepEqual([r.added, r.removed, r.pending, r.reverted, r.mine], [42, 18, true, false, false]);
  assert.equal(r.lines, null);
  assert.equal(r.hidden, false);
  assert.equal(toRevision(rev({ status: 'reverted' }), NOW).reverted, true);
  assert.equal(isReverted('ACTIVE'), false);
  assert.equal(isReverted(''), false);
  assert.equal(toRevision(rev({ summary: null, sectionTitles: [] }), NOW).summary, '');
  assert.equal(toRevision(rev({ summary: '  ', sectionTitles: ['커리어', '에피소드'] }), NOW).summary, '커리어, 에피소드');
  assert.equal(toRevision(rev({ reportedByMe: true }), NOW).reportedByMe, true);
});

test('위키 데이터: 기본 정보 순서·검토 중 항목·서버 값, 이력 수는 목록 길이를 하한으로', () => {
  const d = toWikiData(wiki(), { items: [rev(), rev({ id: 2, createdAt: new Date('2026-12-07T12:00:00Z') })], nextCursor: 2 }, NOW, 'Karmine Corp · 탑');
  assert.deepEqual(d.info.map((r) => r.field), [...INFO_FIELDS]);
  assert.deepEqual(d.info.map((r) => r.value), [null, '2000.07.22', '대한민국', null, 'Karmine Corp · 탑']);
  assert.deepEqual(d.info.filter((r) => r.pending).map((r) => r.field), ['birth']);
  assert.equal(d.version, 4);
  assert.equal(d.nextCursor, 2);
  assert.equal(d.revisionTotal, 11);
  assert.deepEqual(d.lastEdit, { nick: '탑신병자', minutesAgo: 120 });
  assert.equal(d.sections[0]?.base, true);
  assert.equal(d.editBlocked, false);
  const small = toWikiData(wiki({ revisionCount: 0 }), { items: [rev()], nextCursor: null }, NOW, null);
  assert.equal(small.revisionTotal, 1);
});

test('위키 데이터: 이력이 없으면 마지막 편집 없음, 모르는 검토 중 항목 이름은 무시', () => {
  const d = toWikiData(wiki({ pendingInfoFields: ['NOPE'] }), { items: [], nextCursor: null }, NOW, null);
  assert.equal(d.lastEdit, null);
  assert.deepEqual(d.info.filter((r) => r.pending), []);
});

test('섹션 변환: basic→base, pendingDelete→gone/deleted', () => {
  const d = toWikiData(
    wiki({ sections: [sec('x', [['a', 't', true]], { pendingDelete: true })] }),
    { items: [], nextCursor: null },
    NOW,
    null,
  );
  assert.deepEqual(d.sections, [{ id: 'x', title: 'x', base: false, gone: true, paragraphs: [{ id: 'a', text: 't', deleted: true }] }]);
});

test('저장 직후: 이전 목록에 없던 최신 이력만 내 수정으로 표시한다', () => {
  const prev = toWikiData(wiki(), { items: [rev({ id: 3 })], nextCursor: null }, NOW, null);
  const next = toWikiData(wiki(), { items: [rev({ id: 4, memberName: '나', createdAt: NOW }), rev({ id: 3 })], nextCursor: null }, NOW, null);
  const r = withOwnRevision(prev, next);
  assert.equal(r.revisions[0]?.mine, true);
  assert.equal(r.revisions[1]?.mine, false);
  assert.deepEqual(r.lastEdit, { nick: '', minutesAgo: 0 });
  // 새 이력이 없으면 그대로(변경 없는 저장·재조회 실패).
  assert.equal(withOwnRevision(next, next), next);
  const empty = toWikiData(wiki(), { items: [], nextCursor: null }, NOW, null);
  assert.equal(withOwnRevision(prev, empty), empty);
});

const detail = (before: PlayerWikiSection[], after: PlayerWikiSection[], hidden = false): PlayerWikiRevisionDetail => ({
  revisionId: 1,
  before,
  after,
  hidden,
});

test('이력 펼침: 바뀐 문단은 rm+add, 새 문단 add, 지운 문단·삭제 검토 중 rm, 같은 건 무시', () => {
  const lines = toDiffLines(
    detail(
      [sec('s', [['a', '옛 글'], ['b', '같음'], ['c', '지울 글'], ['d', '요청 글']])],
      [sec('s', [['a', '새 글'], ['b', '같음'], ['d', '요청 글', true], ['e', '추가 글']])],
    ),
  );
  assert.deepEqual(lines, [
    { kind: 'rm', text: '옛 글' },
    { kind: 'add', text: '새 글' },
    { kind: 'rm', text: '지울 글' },
    { kind: 'rm', text: '요청 글' },
    { kind: 'add', text: '추가 글' },
  ]);
});

test('이력 펼침: 새 섹션은 제목 add, 사라진 섹션은 제목 rm', () => {
  const lines = toDiffLines(detail([sec('old', [])], [sec('new', [['a', '글']])]));
  assert.deepEqual(lines, [
    { kind: 'add', text: 'new' },
    { kind: 'rm', text: 'old' },
    { kind: 'add', text: '글' },
  ]);
});

test('이력 펼침: 가려진(hidden) 수정과 변화 없는 수정은 빈 배열', () => {
  assert.deepEqual(toDiffLines(detail([sec('s', [['a', 'x']])], [sec('s', [['a', 'y']])], true)), []);
  assert.deepEqual(toDiffLines(detail([sec('s', [['a', 'x']])], [sec('s', [['a', 'x']])])), []);
});

const ws = (id: string, base: boolean, paragraphs: [string, string, boolean?][], gone = false): WikiSection => ({
  id,
  title: id,
  base,
  gone,
  paragraphs: paragraphs.map(([pid, text, del]) => ({ id: pid, text, deleted: del ?? false })),
});

test('저장 섹션: 기존 id 는 유지, 새 섹션·문단은 null, 삭제 검토 중은 빠진다, 순서 유지', () => {
  const before = [ws('career', true, [['p1', 'A'], ['p2', 'B']]), ws('free', false, [['f1', 'F']])];
  const after = [
    ws('free', false, [['f1', 'F']], true), // 섹션 삭제 요청 → 빠짐
    ws('career', true, [['p2', 'B2'], ['p1', 'A', true], ['p-new', '새 문단']]), // 순서 바뀜 + 삭제 요청 + 새 문단
    ws('s-new', false, [['p-x', '새 섹션 글']]),
  ];
  assert.deepEqual(toSaveSections(after, before), [
    {
      id: 'career',
      title: 'career',
      paragraphs: [
        { id: 'p2', text: 'B2' },
        { id: null, text: '새 문단' },
      ],
    },
    { id: null, title: 's-new', paragraphs: [{ id: null, text: '새 섹션 글' }] },
  ]);
});

test('저장 섹션: 서버 id 가 임시 id 모양이어도 이전 본문에 있었으면 기존 것으로 본다', () => {
  const before = [ws('career', true, [['p-1', 'A']])];
  assert.deepEqual(toSaveSections([ws('career', true, [['p-1', 'A2']])], before), [
    { id: 'career', title: 'career', paragraphs: [{ id: 'p-1', text: 'A2' }] },
  ]);
});

test('저장 섹션: 다른 섹션의 문단 id 와 같아도 그 섹션에 없던 문단이면 새 것', () => {
  const before = [ws('a', true, [['p1', 'A']]), ws('b', false, [])];
  const out = toSaveSections([ws('a', true, [['p1', 'A']]), ws('b', false, [['p1', '옮김']])], before);
  assert.equal(out[1]?.paragraphs[0]?.id, null);
});

test('저장 섹션: 비어 있는 기본 섹션도 보낸다(빠지면 서버가 400)', () => {
  const before = [ws('career', true, []), ws('playstyle', true, []), ws('episode', true, [])];
  const out = toSaveSections(before, before);
  assert.deepEqual(out.map((s) => s.id), ['career', 'playstyle', 'episode']);
});
