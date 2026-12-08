import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { buildAll, loadItems, repoRoot, syncTargets, validate } from '../lib.mjs';

const buildDir = join(fileURLToPath(new URL('..', import.meta.url)), 'build');
const items = loadItems();
const read = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

test('소스에 오류가 없다', () => {
  assert.deepEqual(validate(items), []);
});

test('ko·en 모두 같은 키 집합을 낸다(한 항목이 두 언어를 함께 가진다)', () => {
  const files = buildAll(items);
  const arbKeys = (name) => Object.keys(JSON.parse(files[name])).filter((k) => !k.startsWith('@@'));
  assert.deepEqual(arbKeys('app_ko.arb').filter((k) => !k.startsWith('@')), arbKeys('app_en.arb').filter((k) => !k.startsWith('@')));
});

test('커밋된 build/ 가 소스에서 만든 결과와 같다', () => {
  for (const [name, content] of Object.entries(buildAll(items))) {
    assert.equal(read(join(buildDir, name)), content, `${name} 가 소스와 어긋난다 — pnpm i18n:build`);
  }
});

test('Flutter·웹에 복사된 파일이 build/ 와 같다', () => {
  for (const [name, target] of Object.entries(syncTargets)) {
    assert.equal(
      read(join(repoRoot, ...target)),
      read(join(buildDir, name)),
      `${target.join('/')} 가 build/ 와 어긋난다 — pnpm i18n:build`,
    );
  }
});
