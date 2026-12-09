import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { buildDart, buildTs, loadSpec, root, validate } from '../lib.mjs';

const read = (...parts) => readFileSync(join(root, ...parts), 'utf8').split('\r\n').join('\n');

const mini = (endpoint) => ({ version: 1, endpoints: { sample: endpoint } });

describe('명세 검증', () => {
  it('커밋된 명세에 오류가 없다', () => {
    assert.deepEqual(validate(loadSpec()), []);
  });

  it('경로의 {이름}과 pathParams 가 어긋나면 잡는다', () => {
    const errors = validate(mini({ method: 'GET', path: '/a/{id}', auth: false }));
    assert.equal(errors.length, 1);
  });

  it('같은 메서드·경로를 두 번 선언하면 잡는다', () => {
    const spec = loadSpec();
    spec.endpoints.adsAgain = spec.endpoints.ads;
    assert.equal(validate(spec).length, 1);
  });

  it('쿼리에 default 와 required 를 함께 쓰면 잡는다', () => {
    const errors = validate(
      mini({ method: 'GET', path: '/a', auth: false, query: [{ name: 'n', type: 'int', required: true, default: 1 }] }),
    );
    assert.equal(errors.length, 1);
  });
});

describe('생성물', () => {
  const spec = loadSpec();

  it('커밋된 생성물이 명세에서 다시 만든 것과 같다', () => {
    assert.equal(read('lib', 'api_endpoints.dart'), buildDart(spec));
    assert.equal(read('build', 'endpoints.ts'), buildTs(spec));
  });

  it('선택 쿼리만 있는 엔드포인트는 값이 없으면 `?` 를 붙이지 않는다', () => {
    const dart = buildDart(spec);
    const ts = buildTs(spec);
    assert.match(dart, /parts\.isEmpty \? '\/mobile\/me\/notifications\/read'/);
    assert.match(ts, /parts\.length === 0 \? `\/mobile\/me\/notifications\/read`/);
  });

  it('고정 쿼리는 인자가 되지 않고 항상 실린다', () => {
    assert.match(buildDart(spec), /static String shorts\(\{String sort = 'latest'[^\n]*\n[^\n]*\n\s*'category=shorts'/);
    assert.doesNotMatch(buildTs(spec), /category\?:/);
  });
});
