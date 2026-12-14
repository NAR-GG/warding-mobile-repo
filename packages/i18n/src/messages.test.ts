import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const load = (name: string): Record<string, unknown> =>
  JSON.parse(readFileSync(new URL(`../build/web.${name}.json`, import.meta.url), 'utf8'));

function leaves(o: Record<string, unknown>, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  for (const [k, v] of Object.entries(o)) {
    if (v !== null && typeof v === 'object') {
      for (const [kk, vv] of leaves(v as Record<string, unknown>, `${prefix}${k}.`)) out.set(kk, vv);
    } else out.set(`${prefix}${k}`, String(v));
  }
  return out;
}

/** 영어 파일에 한국어가 남아도 되는 키 — 언어 이름은 그 언어로 적는다(관례). */
const ALLOWED_KOREAN = new Set(['mypage.languageKo']);

test('베트남어 메시지에 한국어가 남아 있지 않다(언어 이름 제외)', () => {
  const left = [...leaves(load('vi'))].filter(([k, v]) => /[가-힣]/.test(v) && !ALLOWED_KOREAN.has(k)).map(([k]) => k);
  assert.deepEqual(left, []);
});

test('한국어·베트남어 메시지의 키가 같다', () => {
  assert.deepEqual([...leaves(load('vi')).keys()].sort(), [...leaves(load('ko')).keys()].sort());
});

test('영어 메시지에 한국어가 남아 있지 않다(언어 이름 제외)', () => {
  const left = [...leaves(load('en'))].filter(([k, v]) => /[가-힣]/.test(v) && !ALLOWED_KOREAN.has(k)).map(([k]) => k);
  assert.deepEqual(left, []);
});

test('한국어·영어 메시지의 키가 같다', () => {
  const ko = new Set(leaves(load('ko')).keys());
  const en = new Set(leaves(load('en')).keys());
  assert.deepEqual([...ko].filter((k) => !en.has(k)), [], '영어에 없는 키');
  assert.deepEqual([...en].filter((k) => !ko.has(k)), [], '한국어에 없는 키');
});
