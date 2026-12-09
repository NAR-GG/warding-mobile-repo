import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = dirname(fileURLToPath(import.meta.url));

const METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
const SCALARS = new Set(['string', 'int']);
const NAME = /^[a-z][A-Za-z0-9]*$/;

export function loadSpec() {
  return JSON.parse(readFileSync(join(root, 'source', 'endpoints.json'), 'utf8'));
}

export function pathParamNames(path) {
  return [...path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
}

export function paramName(q) {
  return q.param ?? q.name;
}

export function validate(spec) {
  const errors = [];
  const seen = new Map();
  for (const [key, ep] of Object.entries(spec.endpoints)) {
    const at = `endpoints.${key}`;
    if (!NAME.test(key)) errors.push(`${at}: 이름은 lowerCamelCase`);
    if (!METHODS.has(ep.method)) errors.push(`${at}: method ${ep.method}`);
    if (typeof ep.auth !== 'boolean') errors.push(`${at}: auth 는 boolean`);
    if (!ep.path?.startsWith('/') || ep.path.includes('?')) errors.push(`${at}: path 는 / 로 시작하고 쿼리를 넣지 않는다`);
    const dupKey = `${ep.method} ${ep.path.replace(/\{\w+\}/g, '{}')}`;
    if (seen.has(dupKey)) errors.push(`${at}: ${seen.get(dupKey)} 와 메서드·경로가 같다`);
    seen.set(dupKey, key);
    const declared = Object.keys(ep.pathParams ?? {});
    const inPath = pathParamNames(ep.path);
    if (declared.join() !== inPath.join()) errors.push(`${at}: pathParams ${declared} ≠ path ${inPath}`);
    for (const [n, t] of Object.entries(ep.pathParams ?? {})) {
      if (!SCALARS.has(t)) errors.push(`${at}: pathParams.${n} 타입 ${t}`);
    }
    const names = new Set(declared);
    for (const q of ep.query ?? []) {
      const where = `${at}.query.${q.name}`;
      if (q.type === 'utcOffset') {
        if (q.name !== 'utcOffset') errors.push(`${where}: utcOffset 종류는 이름이 utcOffset`);
      } else if (!SCALARS.has(q.type)) errors.push(`${where}: 타입 ${q.type}`);
      if (q.fixed !== undefined) {
        if (q.type !== 'string' || q.repeated || q.required || q.default !== undefined) errors.push(`${where}: fixed 는 단독으로만`);
        continue;
      }
      if (q.default !== undefined && (q.required || q.repeated)) errors.push(`${where}: default 는 필수·반복과 함께 못 쓴다`);
      if (q.omitZero && (q.type !== 'int' || q.required || q.repeated || q.default !== undefined)) errors.push(`${where}: omitZero 는 선택 정수에만`);
      if (q.default !== undefined && typeof q.default !== (q.type === 'int' ? 'number' : 'string')) errors.push(`${where}: default 타입`);
      const p = paramName(q);
      if (names.has(p)) errors.push(`${where}: 인자 이름 ${p} 중복`);
      names.add(p);
    }
  }
  return errors;
}

const dartType = (t) => (t === 'int' || t === 'utcOffset' ? 'int' : 'String');
const tsType = (t) => (t === 'int' || t === 'utcOffset' ? 'number' : 'string');
const literal = (v) => (typeof v === 'number' ? String(v) : `'${v}'`);

function params(ep) {
  const list = [];
  for (const [name, type] of Object.entries(ep.pathParams ?? {})) {
    list.push({ kind: 'path', name, type, required: true });
  }
  for (const q of ep.query ?? []) {
    if (q.fixed !== undefined) continue;
    list.push({
      kind: 'query',
      name: paramName(q),
      type: q.type,
      repeated: Boolean(q.repeated),
      required: q.type === 'utcOffset' || Boolean(q.required),
      default: q.default,
    });
  }
  return list;
}

const hasAlwaysQuery = (ep) =>
  (ep.query ?? []).some((q) => q.fixed !== undefined || q.type === 'utcOffset' || q.required || q.default !== undefined);

const pathTemplate = (ep, piece) => ep.path.replace(/\{(\w+)\}/g, (_, n) => piece(n, ep.pathParams[n]));

const dartPathEnc = (n, t) => (t === 'string' ? `\${Uri.encodeComponent(${n})}` : `$${n}`);
const tsPathEnc = (n, t) => (t === 'string' ? `\${encodeURIComponent(p.${n})}` : `\${String(p.${n})}`);

function dartQueryItems(ep) {
  const items = [];
  for (const q of ep.query ?? []) {
    const k = q.name;
    if (q.fixed !== undefined) {
      items.push(`'${k}=${q.fixed}'`);
      continue;
    }
    const p = paramName(q);
    const embed = (name) => (q.type === 'string' ? `\${Uri.encodeQueryComponent(${name})}` : `$${name}`);
    if (q.type === 'utcOffset') items.push(`'${k}=$${p}'`);
    else if (q.repeated && q.required) items.push(`for (final v in ${p}) '${k}=${embed('v')}'`);
    else if (q.repeated) items.push(`if (${p} != null) for (final v in ${p}) '${k}=${embed('v')}'`);
    else if (q.required || q.default !== undefined) items.push(`'${k}=${embed(p)}'`);
    else if (q.type === 'string') items.push(`if (${p} != null && ${p}.isNotEmpty) '${k}=${embed(p)}'`);
    else if (q.omitZero) items.push(`if (${p} != null && ${p} != 0) '${k}=${embed(p)}'`);
    else items.push(`if (${p} != null) '${k}=${embed(p)}'`);
  }
  return items;
}

function dartMethod(key, ep) {
  const ps = params(ep);
  const sig = ps.map((p) => {
    const t = p.repeated ? `List<${dartType(p.type)}>` : dartType(p.type);
    if (p.required) return `required ${t} ${p.name}`;
    if (p.default !== undefined) return `${t} ${p.name} = ${literal(p.default)}`;
    return `${t}? ${p.name}`;
  });
  const args = sig.length > 0 ? `{${sig.join(', ')}}` : '';
  const path = pathTemplate(ep, dartPathEnc);
  const items = dartQueryItems(ep);
  if (items.length === 0) return [`  static String ${key}(${args}) => '${path}';`];
  const lines = [`  static String ${key}(${args}) {`, '    final parts = <String>['];
  for (const it of items) lines.push(`      ${it},`);
  lines.push('    ];');
  lines.push(
    hasAlwaysQuery(ep)
      ? `    return '${path}?\${parts.join('&')}';`
      : `    return parts.isEmpty ? '${path}' : '${path}?\${parts.join('&')}';`,
  );
  lines.push('  }');
  return lines;
}

export function buildDart(spec) {
  const out = [
    '// GENERATED — packages/api-contract/build.mjs 가 만든다. 직접 고치지 않는다.',
    '// 값을 바꾸려면 packages/api-contract/source/endpoints.json 을 고치고 `pnpm api-contract:build`.',
    '',
    'class ApiEndpoints {',
    '  ApiEndpoints._();',
    '',
  ];
  for (const [key, ep] of Object.entries(spec.endpoints)) out.push(...dartMethod(key, ep), '');
  out.pop();
  out.push('}', '');
  return out.join('\n');
}

function tsQueryItems(ep) {
  const items = [];
  for (const q of ep.query ?? []) {
    const k = q.name;
    if (q.fixed !== undefined) {
      items.push(`'${k}=${q.fixed}'`);
      continue;
    }
    const p = paramName(q);
    const val = (expr) => (q.type === 'string' ? `encodeURIComponent(${expr})` : `String(${expr})`);
    if (q.type === 'utcOffset') items.push(`\`${k}=\${String(p.${p})}\``);
    else if (q.repeated && q.required) items.push(`...p.${p}.map((v) => \`${k}=\${${val('v')}}\`)`);
    else if (q.repeated) items.push(`...(p.${p} ?? []).map((v) => \`${k}=\${${val('v')}}\`)`);
    else if (q.required) items.push(`\`${k}=\${${val(`p.${p}`)}}\``);
    else if (q.default !== undefined) items.push(`\`${k}=\${${val(`(p.${p} ?? ${literal(q.default)})`)}}\``);
    else if (q.type === 'string') items.push(`...(p.${p} ? [\`${k}=\${${val(`p.${p}`)}}\`] : [])`);
    else if (q.omitZero) items.push(`...(p.${p} ? [\`${k}=\${${val(`p.${p}`)}}\`] : [])`);
    else items.push(`...(p.${p} != null ? [\`${k}=\${${val(`p.${p}`)}}\`] : [])`);
  }
  return items;
}

function tsMember(key, ep) {
  const ps = params(ep);
  const fields = ps.map((p) => {
    const t = p.repeated ? `readonly ${tsType(p.type)}[]` : tsType(p.type);
    return p.required ? `${p.name}: ${t}` : `${p.name}?: ${t} | null | undefined`;
  });
  const allOptional = ps.every((p) => !p.required);
  const arg = ps.length === 0 ? '' : `p: { ${fields.join('; ')} }${allOptional ? ' = {}' : ''}`;
  const path = pathTemplate(ep, tsPathEnc);
  const items = tsQueryItems(ep);
  if (items.length === 0) return [`  ${key}: (${arg}): string => \`${path}\`,`];
  const lines = [`  ${key}: (${arg}): string => {`, '    const parts = ['];
  for (const it of items) lines.push(`      ${it},`);
  lines.push('    ];');
  lines.push(
    hasAlwaysQuery(ep)
      ? `    return \`${path}?\${parts.join('&')}\`;`
      : `    return parts.length === 0 ? \`${path}\` : \`${path}?\${parts.join('&')}\`;`,
  );
  lines.push('  },');
  return lines;
}

export function buildTs(spec) {
  const out = [
    '// GENERATED — packages/api-contract/build.mjs 가 만든다. 직접 고치지 않는다.',
    '// 값을 바꾸려면 packages/api-contract/source/endpoints.json 을 고치고 `pnpm api-contract:build`.',
    '',
    'export const endpoints = {',
  ];
  for (const [key, ep] of Object.entries(spec.endpoints)) out.push(...tsMember(key, ep));
  out.push('} as const;', '');
  return out.join('\n');
}
