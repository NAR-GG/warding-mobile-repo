import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';

import { ANALYTICS_EVENT, ANALYTICS_PAGE, ANALYTICS_PROP } from './analyticsNames';

const DART = resolve(process.cwd(), '../mobile/lib/core/util/analytics_events.dart');
const NEWLINE = String.fromCharCode(13, 10);

function dartValues(cls: string): Map<string, string> {
  const src = readFileSync(DART, 'utf8').split(NEWLINE).join('\n');
  const start = src.indexOf(`class ${cls} {`);
  const end = src.indexOf(['', '}'].join('\n'), start);
  const block = start < 0 || end < 0 ? '' : src.slice(start, end);
  const out = new Map<string, string>();
  for (const m of block.matchAll(/static const String (\w+) =\s*'([^']*)';/g)) out.set(m[1]!, m[2]!);
  return out;
}

const sorted = (values: Iterable<string>) => [...values].sort();

describe('analyticsNames — Dart analytics_events.dart 의 짝', () => {
  it('프로퍼티 이름·값이 Dart AnalyticsProp 와 같다', () => {
    const dart = dartValues('AnalyticsProp');
    assert.deepEqual(sorted(Object.values(ANALYTICS_PROP)), sorted(dart.values()));
    for (const [name, value] of Object.entries(ANALYTICS_PROP)) assert.equal(dart.get(name), value, name);
  });

  it('화면 이름이 Dart AnalyticsPage 와 같다(none 제외)', () => {
    const dart = dartValues('AnalyticsPage');
    dart.delete('none');
    assert.deepEqual(sorted(Object.values(ANALYTICS_PAGE)), sorted(dart.values()));
    for (const [name, value] of Object.entries(ANALYTICS_PAGE)) assert.equal(dart.get(name), value, name);
  });

  it('웹이 보내는 이벤트 이름이 Dart AnalyticsEvent 에 있다', () => {
    const dart = dartValues('AnalyticsEvent');
    for (const [name, value] of Object.entries(ANALYTICS_EVENT)) assert.equal(dart.get(name), value, name);
  });
});
