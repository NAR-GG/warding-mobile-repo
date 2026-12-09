import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const LOCALES = ['ko', 'en'];
export const SCOPES = ['shared', 'native', 'web'];

const root = dirname(fileURLToPath(import.meta.url));
const ARB_KEY = /^[a-z][A-Za-z0-9]*$/;
const WEB_PATH = /^[A-Za-z][A-Za-z0-9]*(\.[A-Za-z0-9]+)*$/;
const PLACEHOLDER = /\{(\w+)\}/g;

export const sourcePath = join(root, 'source', 'messages.json');

export function loadItems(path = sourcePath) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

const namesIn = (value) => [...value.matchAll(PLACEHOLDER)].map((m) => m[1]);
const hasArb = (item) => item.scope === 'shared' || item.scope === 'native';
const hasWeb = (item) => item.scope === 'shared' || item.scope === 'web';

export function arbKeyFromPath(path) {
  const [head, ...rest] = path.split('.');
  return head + rest.map((part) => part[0].toUpperCase() + part.slice(1)).join('');
}

export function arbKeyOf(item) {
  if (item.arbKey !== undefined) return item.arbKey;
  if (item.scope === 'shared' && Array.isArray(item.webPaths) && typeof item.webPaths[0] === 'string') {
    return arbKeyFromPath(item.webPaths[0]);
  }
  return undefined;
}

const label = (item, index) => arbKeyOf(item) ?? item.webPaths?.[0] ?? `#${index}`;

export function validate(items) {
  const errors = [];
  const arbKeys = new Map();
  const webPaths = new Map();

  items.forEach((item, index) => {
    const at = label(item, index);
    const fail = (message) => errors.push(`${at}: ${message}`);

    if (!SCOPES.includes(item.scope)) {
      fail(`scope 는 ${SCOPES.join('·')} 중 하나여야 한다`);
      return;
    }
    for (const locale of LOCALES) {
      if (typeof item[locale] !== 'string' || item[locale] === '') fail(`${locale} 값이 비어 있다`);
    }

    if (hasArb(item)) {
      const arbKey = arbKeyOf(item);
      if (typeof arbKey !== 'string' || !ARB_KEY.test(arbKey)) fail('arbKey 는 camelCase 문자열이어야 한다(shared 는 webPaths[0] 에서 정해진다)');
      else if (arbKeys.has(arbKey)) fail('arbKey 가 중복이다');
      else arbKeys.set(arbKey, index);
      if (
        item.scope === 'shared' &&
        item.arbKey !== undefined &&
        Array.isArray(item.webPaths) &&
        typeof item.webPaths[0] === 'string' &&
        item.arbKey === arbKeyFromPath(item.webPaths[0])
      ) {
        fail('arbKey 가 webPaths[0] 에서 정해지는 값과 같으니 생략한다');
      }
    } else {
      if (item.arbKey !== undefined) fail('web 항목에는 arbKey 를 쓰지 않는다');
      if (item.placeholders !== undefined || item.description !== undefined) {
        fail('web 항목에는 ARB 메타(placeholders·description)를 쓰지 않는다');
      }
    }

    if (hasWeb(item)) {
      if (!Array.isArray(item.webPaths) || item.webPaths.length === 0) fail('webPaths 는 비어 있지 않은 배열이어야 한다');
      else {
        for (const path of item.webPaths) {
          if (typeof path !== 'string' || !WEB_PATH.test(path)) fail(`webPaths 의 ${path} 는 점으로 이은 경로여야 한다`);
          else if (webPaths.has(path)) fail(`webPaths 의 ${path} 가 중복이다`);
          else webPaths.set(path, index);
        }
      }
    } else if (item.webPaths !== undefined) {
      fail('native 항목에는 webPaths 를 쓰지 않는다');
    }

    if (hasArb(item)) {
      const declared = Object.keys(item.placeholders ?? {});
      for (const [name, spec] of Object.entries(item.placeholders ?? {})) {
        if (typeof spec?.type !== 'string') fail(`placeholders.${name} 에 type 이 없다`);
      }
      for (const locale of LOCALES) {
        if (typeof item[locale] !== 'string') continue;
        for (const name of namesIn(item[locale])) {
          if (!declared.includes(name)) fail(`${locale} 값의 {${name}} 가 placeholders 에 선언되지 않았다`);
        }
      }
      for (const name of declared) {
        if (typeof item.ko === 'string' && !namesIn(item.ko).includes(name)) fail(`placeholders 의 ${name} 가 ko 값에 없다`);
      }
    }
  });

  const paths = [...webPaths.keys()];
  for (const path of paths) {
    const prefix = paths.find((other) => other !== path && path.startsWith(`${other}.`));
    if (prefix) errors.push(`${path}: 다른 항목 ${prefix} 의 하위 경로다(값과 객체가 겹친다)`);
  }

  return errors;
}

export function toArb(items, locale) {
  const out = { '@@locale': locale };
  for (const item of items) {
    if (!hasArb(item)) continue;
    const arbKey = arbKeyOf(item);
    out[arbKey] = item[locale];
    const used = new Set(namesIn(item[locale]));
    const placeholders = Object.fromEntries(
      Object.entries(item.placeholders ?? {}).filter(([name]) => used.has(name)),
    );
    const meta = {};
    if (locale === 'ko' && item.description !== undefined) meta.description = item.description;
    if (Object.keys(placeholders).length > 0) meta.placeholders = placeholders;
    if (Object.keys(meta).length > 0) out[`@${arbKey}`] = meta;
  }
  return `${JSON.stringify(out, null, 2)}\n`;
}

export function toWeb(items, locale) {
  const tree = {};
  for (const item of items) {
    if (!hasWeb(item)) continue;
    for (const path of item.webPaths) {
      const parts = path.split('.');
      let node = tree;
      for (const part of parts.slice(0, -1)) node = node[part] ??= {};
      node[parts.at(-1)] = item[locale];
    }
  }
  return `${JSON.stringify(tree, null, 2)}\n`;
}

export function buildAll(items) {
  const files = {};
  for (const locale of LOCALES) {
    files[`app_${locale}.arb`] = toArb(items, locale);
    files[`web.${locale}.json`] = toWeb(items, locale);
  }
  return files;
}

export const syncTargets = {
  'web.ko.json': ['apps', 'web', 'src', 'shared', 'i18n', 'messages', 'ko.json'],
  'web.en.json': ['apps', 'web', 'src', 'shared', 'i18n', 'messages', 'en.json'],
};

export const repoRoot = join(root, '..', '..');
