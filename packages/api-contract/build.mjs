#!/usr/bin/env node
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { buildDart, buildTs, loadSpec, root, validate } from './lib.mjs';

const spec = loadSpec();
const errors = validate(spec);
if (errors.length > 0) {
  console.error(`api-contract 소스 오류 ${errors.length}건`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

mkdirSync(join(root, 'build'), { recursive: true });
mkdirSync(join(root, 'lib'), { recursive: true });
writeFileSync(join(root, 'lib', 'api_endpoints.dart'), buildDart(spec));
writeFileSync(join(root, 'build', 'endpoints.ts'), buildTs(spec));

console.log(`생성 완료 — 엔드포인트 ${Object.keys(spec.endpoints).length}개`);
console.log('  packages/api-contract/lib/api_endpoints.dart');
console.log('  packages/api-contract/build/endpoints.ts');
