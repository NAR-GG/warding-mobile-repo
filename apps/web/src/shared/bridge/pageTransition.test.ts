import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';

import { ROUTE_EVENT, canAnimatePageTransition, runPageTransition } from './pageTransition';

type Deferred = { promise: Promise<unknown>; resolve: (v?: unknown) => void; reject: (e: unknown) => void };

const deferred = (): Deferred => {
  let resolve!: (v?: unknown) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<unknown>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

type Fake = {
  hidden: boolean;
  documentElement: { dataset: Record<string, string> };
  startViewTransition?: (cb: () => Promise<void> | void) => unknown;
};

const g = globalThis as unknown as { document?: Fake; window?: EventTarget & { matchMedia?: unknown } };

const tick = () => new Promise<void>((r) => setImmediate(r));

let doc: Fake;
let reduced: boolean;
let finished: Deferred;
let callbackDone: Promise<void> | undefined;
let skipped: number;
let svtCalls: number;
let extra: { ready?: Promise<unknown>; updateCallbackDone?: Promise<unknown> };

beforeEach(() => {
  reduced = false;
  skipped = 0;
  svtCalls = 0;
  finished = deferred();
  callbackDone = undefined;
  extra = {};
  doc = {
    hidden: false,
    documentElement: { dataset: {} },
    startViewTransition: (cb) => {
      svtCalls += 1;
      const transition = {
        finished: finished.promise,
        ...extra,
        skipTransition: () => {
          skipped += 1;
        },
      };
      queueMicrotask(() => {
        callbackDone = Promise.resolve(cb()) as Promise<void>;
      });
      return transition;
    },
  };
  const win = new EventTarget() as EventTarget & { matchMedia?: unknown };
  win.matchMedia = (q: string) => ({ matches: reduced && q === '(prefers-reduced-motion: reduce)' });
  g.document = doc;
  g.window = win;
});

afterEach(async () => {
  mock.timers.reset();
  finished.resolve();
  await tick();
  delete g.document;
  delete g.window;
});

describe('canAnimatePageTransition', () => {
  it('조건이 모두 맞으면 true', () => {
    assert.equal(canAnimatePageTransition(), true);
  });

  it('document 가 없으면 false(SSR)', () => {
    delete g.document;
    assert.equal(canAnimatePageTransition(), false);
  });

  it('탭이 숨겨졌으면 false', () => {
    doc.hidden = true;
    assert.equal(canAnimatePageTransition(), false);
  });

  it('startViewTransition 이 없으면 false', () => {
    delete doc.startViewTransition;
    assert.equal(canAnimatePageTransition(), false);
  });

  it('모션 줄이기가 켜져 있으면 false', () => {
    reduced = true;
    assert.equal(canAnimatePageTransition(), false);
  });
});

describe('runPageTransition', () => {
  it('애니메이션이 불가하면 navigate 만 즉시 한 번 부른다', () => {
    delete doc.startViewTransition;
    let navigated = 0;
    runPageTransition('forward', () => {
      navigated += 1;
    });
    assert.equal(navigated, 1);
    assert.equal(doc.documentElement.dataset.vt, undefined);
  });

  it('진행 중에는 방향을 dataset 에 싣고, 끝나면 지우고 다시 가능해진다', async () => {
    let navigated = 0;
    runPageTransition('back', () => {
      navigated += 1;
    });
    assert.equal(doc.documentElement.dataset.vt, 'back');
    assert.equal(canAnimatePageTransition(), false);
    await tick();
    assert.equal(navigated, 1);
    assert.equal(svtCalls, 1);

    window.dispatchEvent(new Event(ROUTE_EVENT));
    finished.resolve();
    await tick();
    assert.equal(doc.documentElement.dataset.vt, undefined);
    assert.equal(canAnimatePageTransition(), true);
  });

  it('진행 중에 또 호출하면 변환 없이 navigate 만 한다', async () => {
    runPageTransition('forward', () => {});
    await tick();
    let second = 0;
    runPageTransition('back', () => {
      second += 1;
    });
    assert.equal(second, 1);
    assert.equal(svtCalls, 1);
    assert.equal(doc.documentElement.dataset.vt, 'forward');
    window.dispatchEvent(new Event(ROUTE_EVENT));
    finished.resolve();
    await tick();
  });

  it('라우트 이벤트가 오면 30ms 뒤에 커밋 대기를 푼다(타임아웃 skip 없음)', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    runPageTransition('forward', () => {});
    await tick();
    let resolved = false;
    callbackDone!.then(() => {
      resolved = true;
    });
    window.dispatchEvent(new Event(ROUTE_EVENT));
    await tick();
    assert.equal(resolved, false);
    mock.timers.tick(29);
    await tick();
    assert.equal(resolved, false);
    mock.timers.tick(1);
    await tick();
    assert.equal(resolved, true);
    mock.timers.tick(1000);
    await tick();
    assert.equal(skipped, 0);
    finished.resolve();
    await tick();
  });

  it('라우트 이벤트가 두 번 와도 한 번만 처리한다', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    runPageTransition('forward', () => {});
    await tick();
    window.dispatchEvent(new Event(ROUTE_EVENT));
    window.dispatchEvent(new Event(ROUTE_EVENT));
    mock.timers.tick(30);
    await tick();
    mock.timers.tick(5000);
    await tick();
    assert.equal(skipped, 0);
    finished.resolve();
    await tick();
  });

  it('250ms 안에 라우트 이벤트가 없으면 skipTransition 으로 포기한다', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    runPageTransition('forward', () => {});
    await tick();
    mock.timers.tick(249);
    await tick();
    assert.equal(skipped, 0);
    mock.timers.tick(1);
    await tick();
    assert.equal(skipped, 1);
    await callbackDone;
    finished.resolve();
    await tick();
    assert.equal(doc.documentElement.dataset.vt, undefined);
  });

  it('포기한 뒤 늦게 온 라우트 이벤트는 무시한다', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    runPageTransition('forward', () => {});
    await tick();
    mock.timers.tick(250);
    await tick();
    window.dispatchEvent(new Event(ROUTE_EVENT));
    mock.timers.tick(1000);
    await tick();
    assert.equal(skipped, 1);
    finished.resolve();
    await tick();
  });

  it('skip 으로 ready·updateCallbackDone 이 거부돼도 처리되지 않은 거부가 남지 않는다', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown) => unhandled.push(reason);
    process.on('unhandledRejection', onUnhandled);
    try {
      extra = {
        ready: Promise.reject(new Error('skipped-ready')),
        updateCallbackDone: Promise.reject(new Error('skipped-callback')),
      };
      runPageTransition('forward', () => {});
      await tick();
      mock.timers.tick(250);
      await tick();
      finished.resolve();
      await tick();
      await tick();
      assert.deepEqual(unhandled, []);
      assert.equal(doc.documentElement.dataset.vt, undefined);
      assert.equal(canAnimatePageTransition(), true);
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });

  it('finished 가 거부돼도 상태를 되돌린다', async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown) => unhandled.push(reason);
    process.on('unhandledRejection', onUnhandled);
    try {
      runPageTransition('forward', () => {});
      await tick();
      window.dispatchEvent(new Event(ROUTE_EVENT));
      finished.reject(new Error('aborted'));
      await tick();
      await tick();
      assert.deepEqual(unhandled, []);
      assert.equal(doc.documentElement.dataset.vt, undefined);
      assert.equal(canAnimatePageTransition(), true);
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });

  it('ready·updateCallbackDone 이 없는 구현도 동작한다', async () => {
    runPageTransition('forward', () => {});
    await tick();
    window.dispatchEvent(new Event(ROUTE_EVENT));
    finished.resolve();
    await tick();
    assert.equal(canAnimatePageTransition(), true);
  });

  it('startViewTransition 이 던지면 상태를 되돌리고 navigate 를 한 번 부른다', () => {
    doc.startViewTransition = () => {
      throw new Error('boom');
    };
    let navigated = 0;
    runPageTransition('forward', () => {
      navigated += 1;
    });
    assert.equal(navigated, 1);
    assert.equal(doc.documentElement.dataset.vt, undefined);
    assert.equal(canAnimatePageTransition(), true);
  });
});
