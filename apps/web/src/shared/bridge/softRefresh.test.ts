import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { installSoftRefresh } from './softRefresh';

describe('installSoftRefresh', () => {
  it('설치하면 전역 함수가 refresh 를 부르고, 해제하면 사라진다', () => {
    const win: { __wardingRefresh?: () => void } = {};
    let calls = 0;
    const uninstall = installSoftRefresh(() => {
      calls += 1;
    }, win);

    assert.equal(typeof win.__wardingRefresh, 'function');
    win.__wardingRefresh?.();
    assert.equal(calls, 1);

    uninstall();
    assert.equal(win.__wardingRefresh, undefined);
  });

  it('나중에 설치된 함수가 있으면 이전 해제가 지우지 않는다', () => {
    const win: { __wardingRefresh?: () => void } = {};
    const first = installSoftRefresh(() => undefined, win);
    const second = () => undefined;
    installSoftRefresh(second, win);

    first();
    assert.equal(win.__wardingRefresh, second);
  });
});
