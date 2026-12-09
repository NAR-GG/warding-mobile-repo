import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, extname, isAbsolute, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));

export const repoRoot = join(root, '..', '..');
export const sourceDir = join(root, 'source');
export const manifestPath = join(root, 'manifest.json');
export const appRoot = join(repoRoot, 'apps', 'mobile', 'assets');
export const webRoot = join(repoRoot, 'apps', 'web', 'public');
export const pubspecPath = join(repoRoot, 'apps', 'mobile', 'pubspec.yaml');

const TEXT_EXTENSIONS = new Set(['.svg', '.txt', '.json']);

export const isText = (path) => TEXT_EXTENSIONS.has(extname(path).toLowerCase());

export function loadManifest(path = manifestPath) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function targetsOf(entry) {
  return [
    ...(entry.app ? [{ kind: 'app', rel: entry.app, abs: join(appRoot, entry.app) }] : []),
    ...(entry.web ?? []).map((rel) => ({ kind: 'web', rel, abs: join(webRoot, rel) })),
  ];
}

export function sameBytes(a, b, text) {
  if (!text) return a.equals(b);
  const fold = (buffer) => Buffer.from(buffer.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
  return fold(a).equals(fold(b));
}

export function pubspecAssetDirs(pubspec = readFileSync(pubspecPath, 'utf8')) {
  const dirs = [];
  let inAssets = false;
  for (const line of pubspec.split(/\r?\n/)) {
    if (/^\s{2}assets:\s*$/.test(line)) {
      inAssets = true;
      continue;
    }
    if (!inAssets) continue;
    const item = line.match(/^\s{4}-\s+(assets\/\S+)\s*$/);
    if (item) {
      dirs.push(item[1]);
    } else if (line.trim() !== '' && !line.trim().startsWith('#')) {
      break;
    }
  }
  return dirs;
}

export function declaredDirHolds(dir, file) {
  const prefix = `${dir.replace(/\/$/, '')}/`;
  return file.startsWith(prefix) && !file.slice(prefix.length).includes('/');
}

function unsafe(path) {
  return typeof path !== 'string' || path === '' || isAbsolute(path) || normalize(path).split(/[\\/]/).includes('..') || path.includes('\\');
}

export function validate(manifest, { checkSources = true } = {}) {
  const errors = [];
  if (manifest.version !== 1) errors.push('version 은 1 이어야 한다');
  if (!Array.isArray(manifest.entries) || manifest.entries.length === 0) {
    errors.push('entries 가 비었다');
    return errors;
  }
  const ids = new Set();
  const dests = new Map();
  const dirs = pubspecAssetDirs();
  for (const entry of manifest.entries) {
    const name = entry.id ?? '(id 없음)';
    if (unsafe(entry.id)) errors.push(`${name}: id 가 안전한 상대 경로가 아니다`);
    if (ids.has(entry.id)) errors.push(`${name}: id 가 중복이다`);
    ids.add(entry.id);
    if (unsafe(entry.app)) errors.push(`${name}: app 경로가 안전한 상대 경로가 아니다`);
    if (!Array.isArray(entry.web) || entry.web.length === 0) errors.push(`${name}: web 은 비어 있지 않은 배열이어야 한다`);
    for (const target of targetsOf(entry)) {
      if (unsafe(target.rel)) {
        errors.push(`${name}: ${target.kind} 경로가 안전한 상대 경로가 아니다 — ${target.rel}`);
        continue;
      }
      const key = `${target.kind}:${target.rel}`;
      if (dests.has(key)) errors.push(`${name}: ${key} 가 ${dests.get(key)} 와 겹친다`);
      dests.set(key, name);
    }
    if (!unsafe(entry.app) && !dirs.some((dir) => declaredDirHolds(dir, `assets/${entry.app}`))) {
      errors.push(`${name}: pubspec 의 assets: 에 ${entry.app} 가 속한 디렉터리가 선언돼 있지 않다 — 앱이 번들에 넣지 못한다`);
    }
    if (checkSources && !unsafe(entry.id) && !existsSync(join(sourceDir, entry.id))) errors.push(`${name}: source/${entry.id} 가 없다`);
  }
  return errors;
}

function listFiles(dir, base = dir, out = []) {
  for (const name of readdirSync(dir)) {
    const abs = join(dir, name);
    if (statSync(abs).isDirectory()) listFiles(abs, base, out);
    else out.push(abs.slice(base.length + 1).split('\\').join('/'));
  }
  return out;
}

export function orphanSources(manifest) {
  const known = new Set(manifest.entries.map((entry) => entry.id));
  return listFiles(sourceDir).filter((file) => !known.has(file));
}

export function plan(manifest) {
  const rows = [];
  for (const entry of manifest.entries) {
    const source = join(sourceDir, entry.id);
    const text = isText(entry.id);
    const sourceBytes = readFileSync(source);
    for (const target of targetsOf(entry)) {
      const present = existsSync(target.abs);
      const inSync = present && sameBytes(sourceBytes, readFileSync(target.abs), text);
      rows.push({ id: entry.id, source, target, present, inSync });
    }
  }
  return rows;
}
