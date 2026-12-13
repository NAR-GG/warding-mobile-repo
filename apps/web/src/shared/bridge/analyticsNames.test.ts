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

// 앱(web_track.dart)은 웹 이벤트를 이름 목록이 아니라 형식 규칙으로 거른다. 그래서 웹은 Dart 에 없는
// 이벤트·프로퍼티·화면을 **더 가져도 된다**(웹 배포만으로 추가). 대신 두 가지를 지킨다 —
// ① Dart 와 같은 이름이면 값도 같다(같은 지표를 두 이름으로 쪼개지 않는다) ② 모든 이름이 앱 규칙을 통과한다.
const RULE = /^[a-z][a-z0-9_]{0,49}$/; // web_track.dart 의 kWebTrackName 과 같다
const MAX_STRING = 100; // kWebTrackMaxString

function sameWhereShared(web: Record<string, string>, dart: Map<string, string>) {
  for (const [name, value] of Object.entries(web)) {
    const d = dart.get(name);
    if (d !== undefined) assert.equal(value, d, name);
  }
}

function followsRule(values: Iterable<string>) {
  for (const v of values) {
    assert.match(v, RULE, v);
    assert.ok(!v.startsWith('mp_'), v);
  }
}

describe('analyticsNames — 앱 규칙·Dart 짝', () => {
  it('프로퍼티: Dart 와 겹치는 이름은 값이 같고, 모두 규칙을 통과한다', () => {
    sameWhereShared(ANALYTICS_PROP, dartValues('AnalyticsProp'));
    followsRule(Object.values(ANALYTICS_PROP));
  });

  it('화면: Dart 와 겹치는 이름은 값이 같고, 모두 규칙을 통과한다', () => {
    sameWhereShared(ANALYTICS_PAGE, dartValues('AnalyticsPage'));
    followsRule(Object.values(ANALYTICS_PAGE));
  });

  it('이벤트: Dart 와 겹치는 이름은 값이 같고, 모두 규칙을 통과한다', () => {
    sameWhereShared(ANALYTICS_EVENT, dartValues('AnalyticsEvent'));
    followsRule(Object.values(ANALYTICS_EVENT));
  });

  it('규칙 상수가 Dart 와 같다', () => {
    const src = readFileSync(resolve(process.cwd(), '../mobile/lib/app/bridge/web_track.dart'), 'utf8');
    assert.ok(src.includes(`RegExp(r'${RULE.source}')`), 'kWebTrackName');
    assert.ok(src.includes(`kWebTrackMaxString = ${MAX_STRING};`), 'kWebTrackMaxString');
  });
});
