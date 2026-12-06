// 뉴스 매퍼 회귀 테스트 — fixture 는 실제 응답(`GET /api/home/news` 앞 3건, 2026-11-24).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

import { decodeEntities, toNewsArticle, toNewsArticles } from './mappers';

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

test('엔티티: 여러 자리 10진·대문자 16진·범위 경계(10진)', () => {
  assert.equal(decodeEntities('&#128512;'), '😀');
  assert.equal(decodeEntities('&#1114111;').codePointAt(0), 0x10ffff);
  assert.equal(decodeEntities('&#1114112;'), '&#1114112;');
  assert.equal(decodeEntities('&#xABC;&#xaBc;'), '઼઼');
  assert.equal(decodeEntities('&#x0;'), '\u0000');
  assert.equal(decodeEntities('&#12a;'), '&#12a;');
  assert.equal(decodeEntities('&#xg1;'), '&#xg1;');
  assert.equal(decodeEntities('a&amp;b&amp;c &lt;b&gt;'), 'a&b&c <b>');
  assert.equal(decodeEntities('x&amp'), 'x&amp');
  assert.equal(decodeEntities('plain'), 'plain');
});
