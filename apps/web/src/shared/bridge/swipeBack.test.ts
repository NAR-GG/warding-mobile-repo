import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { installSwipeBack } from './swipeBack';

describe('installSwipeBack', () => {
  it('설치하면 전역 함수가 back 을 부르고, 해제하면 사라진다', () => {
    const win: { __wardingSwipeBack?: () => boolean } = {};
    let calls = 0;
    const uninstall = installSwipeBack(() => {
      calls += 1;
      return true;
    }, win);

    assert.equal(win.__wardingSwipeBack?.(), true);
    assert.equal(calls, 1);

    uninstall();
    assert.equal(win.__wardingSwipeBack, undefined);
  });

  it('나중에 설치된 함수가 있으면 이전 해제가 지우지 않는다', () => {
    const win: { __wardingSwipeBack?: () => boolean } = {};
    const first = installSwipeBack(() => false, win);
    const second = () => false;
    installSwipeBack(second, win);

    first();
    assert.equal(win.__wardingSwipeBack, second);
  });
});
