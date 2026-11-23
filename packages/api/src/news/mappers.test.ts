// 뉴스 매퍼 회귀 테스트 — fixture 는 실제 응답(`GET /api/home/news` 앞 3건, 2026-11-24).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

import { decodeEntities, toNewsArticles } from './mappers';

const here = dirname(fileURLToPath(import.meta.url));
const fixture = JSON.parse(readFileSync(join(here, 'fixtures', 'news.json'), 'utf8'));

test('배열을 옮긴다', () => {
  const list = toNewsArticles(fixture);
  assert.equal(list.length, 3);
  const a = list[0]!;
  assert.ok(a.title.length > 0);
  assert.ok(a.office.length > 0);
  assert.ok(a.createdAt instanceof Date);
});

test('HTML 엔티티를 푼다', () => {
  assert.equal(decodeEntities('&#39;도카&#39; &quot;쇼&quot; &amp; 딜'), `'도카' "쇼" & 딜`);
});

test('배열이 아니면 던진다', () => {
  assert.throws(() => toNewsArticles({}));
});
