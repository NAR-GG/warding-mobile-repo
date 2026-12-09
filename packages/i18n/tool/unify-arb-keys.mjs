#!/usr/bin/env node
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { arbKeyFromPath, loadItems, repoRoot, sourcePath } from '../lib.mjs';

const mobile = join(repoRoot, 'apps', 'mobile');
const dartRoots = ['lib', 'test', 'integration_test'].map((dir) => join(mobile, dir));
const generated = /[\\/]lib[\\/]l10n[\\/]app_localizations[^\\/]*\.dart$/;

function dartFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...dartFiles(path));
    else if (name.endsWith('.dart') && !generated.test(path)) out.push(path);
  }
  return out;
}

function planRenames(items) {
  const candidates = items.filter(
    (item) => item.scope === 'shared' && item.arbKey !== undefined && Array.isArray(item.webPaths) && item.webPaths.length > 0,
  );
  const blocked = new Set();
  for (;;) {
    const finalKey = (item) => (candidates.includes(item) && !blocked.has(item) ? arbKeyFromPath(item.webPaths[0]) : item.arbKey);
    const counts = new Map();
    for (const item of items) {
      const key = finalKey(item);
      if (key !== undefined) counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const before = blocked.size;
    for (const item of candidates) {
      if (!blocked.has(item) && counts.get(arbKeyFromPath(item.webPaths[0])) > 1) blocked.add(item);
    }
    if (blocked.size === before) break;
  }
  const dropOnly = new Map();
  const renames = new Map();
  for (const item of candidates) {
    if (blocked.has(item)) continue;
    const next = arbKeyFromPath(item.webPaths[0]);
    if (next === item.arbKey) dropOnly.set(item.arbKey, next);
    else renames.set(item.arbKey, next);
  }
  return { renames, dropOnly, blocked: candidates.filter((item) => blocked.has(item)).map((item) => item.arbKey) };
}

function rewriteSource(renames, dropOnly) {
  const text = readFileSync(sourcePath, 'utf8');
  const drops = new Set([...renames.keys(), ...dropOnly.keys()]);
  let changed = 0;
  const next = text
    .split('\n')
    .map((line) => {
      const match = line.match(/"scope": "shared", "arbKey": "([A-Za-z0-9]+)", /);
      if (!match || !drops.has(match[1])) return line;
      changed += 1;
      return line.replace(`"arbKey": "${match[1]}", `, '');
    })
    .join('\n');
  if (changed > 0) writeFileSync(sourcePath, next);
  return changed;
}

function rewriteDart(renames) {
  if (renames.size === 0) return { files: 0, sites: 0 };
  const names = [...renames.keys()].sort((a, b) => b.length - a.length).join('|');
  const pattern = new RegExp(`(?<![\\w$.])(l|appStrings\\?|AppLocalizations(?:\\.of\\(context\\)!?)?)\\.(${names})\\b`, 'g');
  let files = 0;
  let sites = 0;
  for (const root of dartRoots) {
    for (const file of dartFiles(root)) {
      const text = readFileSync(file, 'utf8');
      let count = 0;
      const next = text.replace(pattern, (_, receiver, name) => {
        count += 1;
        return `${receiver}.${renames.get(name)}`;
      });
      if (count > 0) {
        writeFileSync(file, next);
        files += 1;
        sites += count;
        console.log(`  ${relative(repoRoot, file).replace(/\\/g, '/')} ${count}곳`);
      }
    }
  }
  return { files, sites };
}

const { renames, dropOnly, blocked } = planRenames(loadItems());
const dropped = rewriteSource(renames, dropOnly);
const { files, sites } = rewriteDart(renames);
console.log(`arbKey 이름 변경 ${renames.size}개, 규칙과 같아 생략 ${dropOnly.size}개, 소스 줄 ${dropped}개 수정`);
console.log(`Dart 호출부 ${files}개 파일 ${sites}곳 수정`);
if (blocked.length > 0) console.log(`이름이 겹쳐 arbKey 를 남긴 항목 ${blocked.length}개: ${blocked.join(', ')}`);
