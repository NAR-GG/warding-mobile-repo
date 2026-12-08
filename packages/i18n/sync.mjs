#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { repoRoot, syncTargets } from './lib.mjs';

const root = dirname(fileURLToPath(import.meta.url));

for (const [name, target] of Object.entries(syncTargets)) {
  const next = readFileSync(join(root, 'build', name), 'utf8');
  const dest = join(repoRoot, ...target);
  let prev = null;
  try {
    prev = readFileSync(dest, 'utf8');
  } catch {
    prev = null;
  }
  if (prev !== null && prev.replace(/\r\n/g, '\n') === next) {
    console.log(`${target.join('/')} 변화 없음`);
  } else {
    writeFileSync(dest, next);
    console.log(`${target.join('/')} 갱신`);
  }
}
