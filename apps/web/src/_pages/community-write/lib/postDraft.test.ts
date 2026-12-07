import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';

import { MAX_DRAFTS, deleteDraft, loadDrafts, saveDraft } from './postDraft';

/**
 * 임시저장 회귀 테스트 — 네이티브 `CommunityDraftRepository` 와 같은 규칙(여러 건·upsert·상한 20)을 못박는다.
 *
 * Node 에는 localStorage 가 없어 최소 구현을 깔아 둔다 — 실제 브라우저 동작이 아니라 **목록 규칙·깨진 값
 * 처리**를 보는 테스트다.
 */

const store = new Map<string, string>();

(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

const KEY = 'warding:community:drafts';
const LEGACY_KEY = 'warding:community:draft';

beforeEach(() => store.clear());

test('저장한 것을 그대로 읽는다', () => {
  const saved = saveDraft({ title: '제목', body: '본문', imageUrls: ['https://x/1.jpg'] });

  const [d] = loadDrafts();
  assert.equal(d?.id, saved.id);
  assert.equal(d?.title, '제목');
  assert.equal(d?.body, '본문');
  assert.deepEqual(d?.imageUrls, ['https://x/1.jpg']);
  assert.equal(typeof d?.savedAt, 'number');
});

test('없으면 빈 배열', () => {
  assert.deepEqual(loadDrafts(), []);
});

test('새 드래프트는 맨 앞에 쌓인다', () => {
  const a = saveDraft({ title: 'a', body: '', imageUrls: [], id: 1 });
  const b = saveDraft({ title: 'b', body: '', imageUrls: [], id: 2 });
  assert.deepEqual(
    loadDrafts().map((d) => d.id),
    [b.id, a.id],
  );
});

test('같은 id 를 다시 저장하면 그 자리를 지우고 맨 앞으로 올린다(upsert)', () => {
  saveDraft({ title: 'a', body: '', imageUrls: [], id: 1 });
  saveDraft({ title: 'b', body: '', imageUrls: [], id: 2 });
  saveDraft({ title: 'a2', body: '', imageUrls: [], id: 1 });

  const list = loadDrafts();
  assert.deepEqual(
    list.map((d) => d.id),
    [1, 2],
  );
  assert.equal(list[0]?.title, 'a2');
});

test('상한을 넘으면 가장 오래된 것부터 버린다', () => {
  for (let i = 1; i <= MAX_DRAFTS + 3; i += 1) saveDraft({ title: `t${i}`, body: '', imageUrls: [], id: i });

  const list = loadDrafts();
  assert.equal(list.length, MAX_DRAFTS);
  assert.equal(list[0]?.id, MAX_DRAFTS + 3);
  assert.equal(list[list.length - 1]?.id, 4);
});

test('deleteDraft 는 그 건만 지운다', () => {
  saveDraft({ title: 'a', body: '', imageUrls: [], id: 1 });
  saveDraft({ title: 'b', body: '', imageUrls: [], id: 2 });
  deleteDraft(1);
  assert.deepEqual(
    loadDrafts().map((d) => d.id),
    [2],
  );
});

test('깨진 JSON 은 지우고 없는 것으로 본다', () => {
  store.set(KEY, '{이건 JSON 이 아니다');
  assert.deepEqual(loadDrafts(), []);
  assert.equal(store.has(KEY), false);
});

test('배열이 아니면 읽지 않는다', () => {
  store.set(KEY, JSON.stringify({ title: 'a' }));
  assert.deepEqual(loadDrafts(), []);
});

test('id·savedAt 이 없는 항목은 건너뛴다', () => {
  store.set(
    KEY,
    JSON.stringify([
      { title: 'x', body: '', imageUrls: [] },
      { id: 5, title: 'ok', body: '', imageUrls: [], savedAt: Date.now() },
    ]),
  );
  assert.deepEqual(
    loadDrafts().map((d) => d.id),
    [5],
  );
});

test('imageUrls 에 문자열이 아닌 것이 섞이면 걸러낸다', () => {
  store.set(
    KEY,
    JSON.stringify([{ id: 1, title: 'a', body: 'b', imageUrls: ['ok', 3, null], savedAt: Date.now() }]),
  );
  assert.deepEqual(loadDrafts()[0]?.imageUrls, ['ok']);
});

test('오래된 것도 스스로 지우지 않는다(네이티브에 만료가 없다)', () => {
  const old = Date.now() - 30 * 86_400_000;
  store.set(KEY, JSON.stringify([{ id: 1, title: 'a', body: 'b', imageUrls: [], savedAt: old }]));
  assert.equal(loadDrafts()[0]?.title, 'a');
});

test('예전 단일 키는 목록으로 옮기고 지운다', () => {
  const at = Date.now();
  store.set(LEGACY_KEY, JSON.stringify({ title: 'old', body: 'b', imageUrls: [], savedAt: at }));

  const list = loadDrafts();
  assert.equal(list.length, 1);
  assert.equal(list[0]?.title, 'old');
  assert.equal(store.has(LEGACY_KEY), false);
  assert.equal(loadDrafts().length, 1);
});

test('editPostId 를 보존한다', () => {
  saveDraft({ title: 'a', body: '', imageUrls: [], editPostId: 77, id: 1 });
  assert.equal(loadDrafts()[0]?.editPostId, 77);
});

// ── 뮤테이션 테스트에서 살아남은 분기: 깨진 항목·localStorage 없음·예전 키 이전 ──
// (steiger 의 shared/lib 모듈 수 상한(15) 때문에 별도 파일로 두지 않고 이 파일에 둔다.)
type LS = { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void };
const g = globalThis as { localStorage?: LS };
const impl = g.localStorage as LS;
afterEach(() => {
  g.localStorage = impl;
});

test('객체가 아닌 항목(null·문자열·숫자)은 버린다', () => {
  store.set(KEY, JSON.stringify([null, 'x', 3, { id: 1, savedAt: 2, title: 't', body: 'b', imageUrls: [] }]));
  assert.deepEqual(loadDrafts().map((d) => d.id), [1]);
});

test('필드가 없거나 타입이 틀리면 기본값: 제목·본문 빈 문자열, 이미지 빈 배열, editPostId·poll 생략', () => {
  store.set(KEY, JSON.stringify([{ id: 1, savedAt: 2 }]));
  const d = loadDrafts()[0];
  assert.deepEqual(d, { id: 1, title: '', body: '', imageUrls: [], savedAt: 2 });
  assert.equal('editPostId' in (d ?? {}), false);
  assert.equal('poll' in (d ?? {}), false);
  store.set(KEY, JSON.stringify([{ id: 1, savedAt: 2, title: 5, body: null, imageUrls: 'x', editPostId: '7', poll: 3 }]));
  assert.deepEqual(loadDrafts()[0], { id: 1, title: '', body: '', imageUrls: [], savedAt: 2 });
});

test('editPostId(숫자)·poll(문자열)은 그대로 읽는다', () => {
  store.set(KEY, JSON.stringify([{ id: 1, savedAt: 2, editPostId: 7, poll: '{"a":1}' }]));
  const d = loadDrafts()[0];
  assert.equal(d?.editPostId, 7);
  assert.equal(d?.poll, '{"a":1}');
});

test('예전 단일 키: savedAt 이 숫자가 아니면 옮기지 않지만 키는 지운다', () => {
  store.set(LEGACY_KEY, JSON.stringify({ title: 'x' }));
  assert.deepEqual(loadDrafts(), []);
  assert.equal(store.has(LEGACY_KEY), false);
  assert.equal(store.has(KEY), false);
});

test('예전 단일 키: savedAt 이 id 가 되어 목록으로 옮겨진다', () => {
  store.set(LEGACY_KEY, JSON.stringify({ title: 'old', body: 'b', imageUrls: ['u'], savedAt: 123 }));
  const r = loadDrafts();
  assert.deepEqual(r.map((d) => [d.id, d.title, d.savedAt]), [[123, 'old', 123]]);
  assert.equal(store.has(LEGACY_KEY), false);
  assert.equal(JSON.parse(store.get(KEY) ?? '[]').length, 1);
});

test('깨진 JSON 은 지우고 빈 배열', () => {
  store.set(KEY, '{broken');
  assert.deepEqual(loadDrafts(), []);
  assert.equal(store.has(KEY), false);
});

test('localStorage 가 없으면: load 는 빈 배열, save 는 저장 객체만 돌려주고, delete 는 조용히 끝난다', () => {
  delete g.localStorage;
  assert.deepEqual(loadDrafts(), []);
  const s = saveDraft({ title: 't', body: 'b', imageUrls: [] });
  assert.equal(s.title, 't');
  assert.equal(typeof s.id, 'number');
  assert.doesNotThrow(() => deleteDraft(1));
  assert.equal(store.size, 0);
});

test('setItem 이 던져도(쿼터) saveDraft 는 던지지 않는다', () => {
  g.localStorage = { ...impl, setItem: () => { throw new Error('quota'); } };
  assert.doesNotThrow(() => saveDraft({ title: 't', body: 'b', imageUrls: [] }));
});

test('같은 id 로 다시 저장하면 자리를 지우고 맨 앞, deleteDraft 는 그 id 만 지운다', () => {
  const a = saveDraft({ id: 1, title: 'a', body: '', imageUrls: [] });
  saveDraft({ id: 2, title: 'b', body: '', imageUrls: [] });
  saveDraft({ id: a.id, title: 'a2', body: '', imageUrls: [] });
  assert.deepEqual(loadDrafts().map((d) => `${d.id}:${d.title}`), ['1:a2', '2:b']);
  deleteDraft(1);
  assert.deepEqual(loadDrafts().map((d) => d.id), [2]);
});
