#!/usr/bin/env node
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildAll, loadItems, validate } from './lib.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const items = loadItems();
const errors = validate(items);
if (errors.length > 0) {
  console.error(`i18n 소스 오류 ${errors.length}건`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

const outDir = join(root, 'build');
mkdirSync(outDir, { recursive: true });
const files = buildAll(items);
for (const [name, content] of Object.entries(files)) writeFileSync(join(outDir, name), content);
console.log(`i18n 생성 ${Object.keys(files).length}개 → packages/i18n/build/ (항목 ${items.length}개)`);
