import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { installSwipeBack } from './swipeBack';

type Win = Parameters<typeof installSwipeBack>[1] & object;

describe('installSwipeBack', () => {
  it('되돌아갈 곳이 있으면 back 에 옵션을 넘기고 true, 없으면 부르지 않고 false', () => {
    const win: Win = {};
    let can = true;
    const seen: unknown[] = [];
    const uninstall = installSwipeBack({ canBack: () => can, back: (o) => seen.push(o) }, win);

    assert.equal(win.__wardingCanSwipeBack?.(), true);
    assert.equal(win.__wardingSwipeBack?.({ animate: false }), true);
    assert.equal(win.__wardingSwipeBack?.(), true);
    assert.deepEqual(seen, [{ animate: false }, {}]);

    can = false;
    assert.equal(win.__wardingCanSwipeBack?.(), false);
    assert.equal(win.__wardingSwipeBack?.(), false);
    assert.equal(seen.length, 2);

    uninstall();
    assert.equal(win.__wardingSwipeBack, undefined);
    assert.equal(win.__wardingCanSwipeBack, undefined);
  });

  it('나중에 설치된 함수가 있으면 이전 해제가 지우지 않는다', () => {
    const win: Win = {};
    const first = installSwipeBack({ canBack: () => false, back: () => {} }, win);
    installSwipeBack({ canBack: () => true, back: () => {} }, win);
    const second = win.__wardingSwipeBack;

    first();
    assert.equal(win.__wardingSwipeBack, second);
    assert.equal(win.__wardingCanSwipeBack?.(), true);
  });
});
