#!/usr/bin/env node
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, relative } from 'node:path';

import { loadManifest, plan, repoRoot, undeclaredSources, validate } from './lib.mjs';

const check = process.argv.includes('--check');
const manifest = loadManifest();

const errors = [...validate(manifest), ...undeclaredSources().map((file) => `source/${file}: pubspec 의 assets: 에 선언된 디렉터리 밖이라 앱 번들에 안 실린다`)];
if (errors.length > 0) {
  for (const error of errors) console.error(`🔴 ${error}`);
  process.exit(1);
}

const rows = plan(manifest);
const stale = rows.filter((row) => !row.inSync);
const show = (row) => relative(repoRoot, row.target.abs).split('\\').join('/');

if (check) {
  if (stale.length > 0) {
    for (const row of stale) console.error(`🔴 ${show(row)} ${row.present ? '가 소스와 다르다' : '가 없다'}`);
    console.error(`에셋 사본이 소스와 어긋난다. 'pnpm assets:sync' 후 커밋해라.`);
    process.exit(1);
  }
  console.log(`에셋 사본 ${rows.length}개가 소스와 같다`);
} else {
  for (const row of stale) {
    mkdirSync(dirname(row.target.abs), { recursive: true });
    copyFileSync(row.source, row.target.abs);
    console.log(`${show(row)} 갱신`);
  }
  console.log(`에셋 ${manifest.entries.length}개 · 사본 ${rows.length}개 중 ${stale.length}개 갱신`);
}
