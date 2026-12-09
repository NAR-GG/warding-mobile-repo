import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { declaredDirHolds, isText, loadManifest, orphanSources, plan, pubspecAssetDirs, sameBytes, targetsOf, validate } from '../lib.mjs';

const manifest = loadManifest();

const entry = (overrides = {}) => ({ id: 'icons/a.svg', app: 'icons/a.svg', web: ['icons/a.svg'], ...overrides });
const mini = (...entries) => ({ version: 1, entries });

describe('매니페스트', () => {
  it('커밋된 매니페스트에 오류가 없다', () => {
    assert.deepEqual(validate(manifest), []);
  });

  it('manifest 에 없는 소스 파일은 없다', () => {
    assert.deepEqual(orphanSources(manifest), []);
  });

  it('id 중복을 잡는다', () => {
    const errors = validate(mini(entry(), entry()), { checkSources: false });
    assert.ok(errors.some((e) => e.includes('중복')));
  });

  it('같은 목적지에 두 항목이 쓰면 잡는다', () => {
    const errors = validate(mini(entry(), entry({ id: 'icons/b.svg' })), { checkSources: false });
    assert.ok(errors.some((e) => e.includes('겹친다')));
  });

  it('상위 경로 이탈과 절대 경로를 잡는다', () => {
    assert.ok(validate(mini(entry({ web: ['../x.svg'] })), { checkSources: false }).length > 0);
    assert.ok(validate(mini(entry({ app: '/etc/x.svg' })), { checkSources: false }).length > 0);
  });

  it('pubspec 에 선언되지 않은 디렉터리의 앱 경로를 잡는다', () => {
    const errors = validate(mini(entry({ app: 'undeclared/dir/a.svg' })), { checkSources: false });
    assert.ok(errors.some((e) => e.includes('pubspec')));
  });

  it('없는 소스 파일을 잡는다', () => {
    const errors = validate(mini(entry({ id: 'icons/not-there.svg', app: 'icons/not-there.svg', web: ['icons/not-there.svg'] })));
    assert.ok(errors.some((e) => e.includes('source/')));
  });
});

describe('pubspec 디렉터리', () => {
  it('assets: 목록을 읽는다', () => {
    const dirs = pubspecAssetDirs('flutter:\n  assets:\n    - assets/images/\n    - assets/icons/\n\n  fonts:\n    - family: X\n');
    assert.deepEqual(dirs, ['assets/images/', 'assets/icons/']);
  });

  it('Flutter 는 디렉터리 선언을 재귀하지 않는다', () => {
    assert.equal(declaredDirHolds('assets/images/', 'assets/images/a.png'), true);
    assert.equal(declaredDirHolds('assets/images/', 'assets/images/sub/a.png'), false);
    assert.equal(declaredDirHolds('assets/images', 'assets/images/a.png'), true);
  });
});

describe('사본 동기화', () => {
  it('앱·웹에 커밋된 사본이 소스와 같다', () => {
    const stale = plan(manifest).filter((row) => !row.inSync);
    assert.deepEqual(stale.map((row) => row.target.rel), [], 'pnpm assets:sync 후 커밋해라');
  });

  it('모든 항목이 앱 사본 1개와 웹 사본 1개 이상을 가진다', () => {
    for (const item of manifest.entries) {
      const kinds = targetsOf(item).map((t) => t.kind);
      assert.equal(kinds.filter((k) => k === 'app').length, 1, item.id);
      assert.ok(kinds.filter((k) => k === 'web').length >= 1, item.id);
    }
  });

  it('텍스트 파일은 줄바꿈만 다르면 같다(Windows autocrlf)', () => {
    const lf = Buffer.from('<svg>\n<path/>\n</svg>\n');
    const crlf = Buffer.from('<svg>\r\n<path/>\r\n</svg>\r\n');
    assert.equal(sameBytes(lf, crlf, true), true);
    assert.equal(sameBytes(lf, crlf, false), false);
  });

  it('텍스트 내용이 다르면 다르다', () => {
    assert.equal(sameBytes(Buffer.from('<svg a/>'), Buffer.from('<svg b/>'), true), false);
  });

  it('이진 파일은 바이트가 그대로 같아야 한다', () => {
    assert.equal(sameBytes(Buffer.from([1, 13, 10, 2]), Buffer.from([1, 10, 2]), false), false);
    assert.equal(isText('a.svg'), true);
    assert.equal(isText('a.png'), false);
  });
});
