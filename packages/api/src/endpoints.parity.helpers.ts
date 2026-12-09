import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const SRC = fileURLToPath(new URL('./', import.meta.url));
const DART_API_CONFIG = join(ROOT, 'apps/mobile/lib/core/config/api_config.dart');
const OPENAPI_SPEC = join(ROOT, 'wiki/references/openapi_spec.json');
const CONTRACT_SPEC = join(ROOT, 'packages/api-contract/source/endpoints.json');

const BASE = '@API@';
const PLACEHOLDER = '{}';

const readText = (file: string): string => readFileSync(file, 'utf8').split('\r\n').join('\n');

export function normalizePath(raw: string): string {
  const cut = raw.split('?')[0] ?? '';
  const segments = cut
    .split('/')
    .filter((s) => s !== '')
    .map((s) => (s.includes('{') || s.includes('$') ? PLACEHOLDER : s));
  return `/${segments.join('/')}`;
}

export function contractPaths(usedIn?: { source: string; pattern: (name: string) => RegExp }): string[] {
  const spec = JSON.parse(readText(CONTRACT_SPEC)) as { endpoints: Record<string, { path: string }> };
  const entries = Object.entries(spec.endpoints).filter(
    ([name]) => usedIn === undefined || usedIn.pattern(name).test(usedIn.source),
  );
  return [...new Set(entries.map(([, e]) => normalizePath(e.path)))].sort();
}

export function dartApiPaths(): string[] {
  const src = readText(DART_API_CONFIG);
  const marker = "'$apiBaseUrl";
  const found = new Set<string>();
  let from = src.indexOf(marker);
  while (from >= 0) {
    let i = from + marker.length;
    let path = '';
    let depth = 0;
    while (i < src.length) {
      const ch = src[i]!;
      if (depth === 0 && (ch === "'" || ch === '?' || ch === '\n')) break;
      if (ch === '$' && src[i + 1] === '{') {
        depth = 1;
        i += 2;
        while (i < src.length && depth > 0) {
          if (src[i] === '{') depth += 1;
          if (src[i] === '}') depth -= 1;
          i += 1;
        }
        path += PLACEHOLDER;
        continue;
      }
      if (ch === '$') {
        i += 1;
        while (i < src.length && /\w/.test(src[i]!)) i += 1;
        path += PLACEHOLDER;
        continue;
      }
      path += ch;
      i += 1;
    }
    if (path.startsWith('/')) found.add(normalizePath(path));
    from = src.indexOf(marker, i);
  }
  for (const path of contractPaths({ source: src, pattern: (name) => new RegExp('\\bApiEndpoints\\.' + name + '\\b') })) found.add(path);
  return [...found].sort();
}

function listServerSources(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) listServerSources(full, out);
    else if (name === 'index.server.ts') out.push(full);
  }
  return out;
}

function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
}

const DECLARATION_TAIL = /const \w+ = (?:\([^)]*\)(?:\s*:\s*[\w<>[\]| ]+)?\s*=>\s*)?$/;
const TEMPLATE = /`((?:[^`\\]|\\.)*)`/g;

type Binding = { params: string[]; body: string };

function collectBindings(src: string): Map<string, Binding> {
  const bindings = new Map<string, Binding>();
  const re = /const (\w+) = (?:\(([^)]*)\)(?:\s*:\s*[\w<>[\]| ]+)?\s*=>\s*)?`((?:[^`\\]|\\.)*)`/g;
  for (const m of src.matchAll(re)) {
    const params = (m[2] ?? '').split(',').map((p) => p.split(':')[0]!.trim()).filter(Boolean);
    bindings.set(m[1]!, { params, body: m[3]! });
  }
  return bindings;
}

function resolveTemplate(body: string, bindings: Map<string, Binding>, depth = 0): string {
  if (depth > 5) return body;
  let out = '';
  let i = 0;
  while (i < body.length) {
    if (body[i] === '$' && body[i + 1] === '{') {
      let level = 1;
      let j = i + 2;
      while (j < body.length && level > 0) {
        if (body[j] === '{') level += 1;
        if (body[j] === '}') level -= 1;
        j += 1;
      }
      const expr = body.slice(i + 2, j - 1).trim();
      const name = /^(\w+)(?:\(.*\))?$/.exec(expr)?.[1];
      if (name === 'API_BASE_URL') out += BASE;
      else if (name !== undefined && bindings.has(name)) out += resolveTemplate(bindings.get(name)!.body, bindings, depth + 1);
      else out += PLACEHOLDER;
      i = j;
      continue;
    }
    out += body[i];
    i += 1;
  }
  return out;
}

export function tsApiPaths(): string[] {
  const found = new Set<string>();
  for (const file of listServerSources(SRC)) {
    const src = stripComments(readText(file));
    for (const path of contractPaths({ source: src, pattern: (name) => new RegExp('\\bendpoints\\.' + name + '\\b') })) found.add(path);
    const bindings = collectBindings(src);
    const literals = [...src.matchAll(TEMPLATE)];
    const chains: string[] = [];
    let previousEnd = -1;
    for (const m of literals) {
      const start = m.index!;
      if (DECLARATION_TAIL.test(src.slice(Math.max(0, start - 120), start))) {
        previousEnd = -1;
        continue;
      }
      const resolved = resolveTemplate(m[1]!, bindings);
      const continues = previousEnd >= 0 && /^\s*\+\s*$/.test(src.slice(previousEnd, start));
      if (continues) chains[chains.length - 1] += resolved;
      else chains.push(resolved);
      previousEnd = start + m[0].length;
    }
    for (const text of chains) {
      if (text.startsWith(BASE)) found.add(normalizePath(text.slice(BASE.length)));
    }
    const outside = src.replace(TEMPLATE, '``');
    for (const [name, binding] of bindings) {
      const used = new RegExp('(?<!const )\\b' + name + '\\b').test(outside);
      const resolved = resolveTemplate(binding.body, bindings);
      if (used && resolved.startsWith(BASE)) found.add(normalizePath(resolved.slice(BASE.length)));
    }
  }
  return [...found].sort();
}

export function specPaths(): string[] {
  const spec = JSON.parse(readText(OPENAPI_SPEC)) as { paths: Record<string, unknown> };
  return Object.keys(spec.paths)
    .filter((p) => p.startsWith('/api/'))
    .map((p) => normalizePath(p.slice('/api'.length)))
    .sort();
}

export function pathsMatch(path: string, reference: string): boolean {
  const sp = path.split('/');
  const sr = reference.split('/');
  return sp.length === sr.length && sp.every((s, i) => s === sr[i] || s === PLACEHOLDER);
}

export function missingFrom(paths: readonly string[], reference: readonly string[]): string[] {
  return paths.filter((p) => !reference.some((r) => pathsMatch(p, r)));
}
