import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { dartApiPaths, missingFrom, specPaths, tsApiPaths } from './endpoints.parity.helpers';

// 2026-12-08 배포됐지만 로컬 스펙 파일에는 아직 없다 — `sync-api-docs` 로 스펙을 받으면 이 목록에서 지운다(안 지우면 아래 테스트가 알려 준다).
const UNDOCUMENTED_IN_SPEC: string[] = [
  '/mobile/players/{}/ratings',
  '/mobile/players/{}/ratings/{}', // ratings/reviews?page=  '/mobile/players/{}/ratings/reviews',size= — 추출기가 쿼리 조립 구간을 {} 로 읽는다
];

const MAX_TYPO_DISTANCE = 2;

function distance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j += 1) rows[0]![j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      rows[i]![j] = Math.min(
        rows[i - 1]![j]! + 1,
        rows[i]![j - 1]! + 1,
        rows[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return rows[a.length]![b.length]!;
}

const dart = dartApiPaths();
const ts = tsApiPaths();
const spec = specPaths();

describe('API 경로 대조 — Dart api_config.dart · packages/api · openapi_spec.json', () => {
  it('두 쪽 모두에서 경로를 충분히 읽어 낸다(추출기가 깨지면 이 테스트가 먼저 실패한다)', () => {
    assert.ok(dart.length >= 50, `Dart 경로 ${dart.length}개`);
    assert.ok(ts.length >= 45, `TS 경로 ${ts.length}개`);
    assert.ok(spec.length >= 100, `스펙 경로 ${spec.length}개`);
    assert.ok(dart.filter((p) => ts.includes(p)).length >= 35, '겹치는 경로가 너무 적다');
  });

  it('한쪽에만 있는 경로가 다른 쪽에만 있는 경로와 거의 같으면 오타를 의심한다', () => {
    const dartOnly = dart.filter((p) => !ts.includes(p));
    const tsOnly = ts.filter((p) => !dart.includes(p));
    const suspects: string[] = [];
    for (const a of tsOnly) {
      for (const b of dartOnly) {
        if (distance(a, b) <= MAX_TYPO_DISTANCE) suspects.push(`TS ${a} ↔ Dart ${b}`);
      }
    }
    assert.deepEqual(suspects, []);
  });

  it('Dart 경로는 스펙에 있다(알려진 예외 제외)', () => {
    const missing = missingFrom(dart, spec);
    assert.deepEqual(
      missing,
      UNDOCUMENTED_IN_SPEC.filter((p) => dart.includes(p)),
    );
  });

  it('TS 경로는 스펙에 있다(알려진 예외 제외)', () => {
    const missing = missingFrom(ts, spec);
    assert.deepEqual(
      missing,
      UNDOCUMENTED_IN_SPEC.filter((p) => ts.includes(p)),
    );
  });

  it('예외 목록의 경로는 아직 어느 한쪽이 부르고, 스펙에는 아직 없다', () => {
    for (const path of UNDOCUMENTED_IN_SPEC) {
      assert.ok(dart.includes(path) || ts.includes(path), `${path} 를 부르는 곳이 없다 — 예외에서 지운다`);
      assert.equal(missingFrom([path], spec).length, 1, `${path} 가 스펙에 생겼다 — 예외에서 지운다`);
    }
  });
});
