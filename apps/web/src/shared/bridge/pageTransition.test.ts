import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';

import { ROUTE_EVENT, canAnimatePageTransition, runPageTransition } from './pageTransition';

type Fake = { hidden: boolean; body: { animate?: (k: unknown, o: unknown) => { finished: Promise<unknown> } } };

const g = globalThis as unknown as { document?: Fake; window?: EventTarget & { matchMedia?: unknown } };

const tick = () => new Promise<void>((r) => setImmediate(r));

let doc: Fake;
let reduced: boolean;
let animations: number;
let finish: () => void;

beforeEach(() => {
  reduced = false;
  animations = 0;
  doc = {
    hidden: false,
    body: {
      animate: () => {
        animations += 1;
        return { finished: new Promise<void>((r) => (finish = r)) };
      },
    },
  };
  const win = new EventTarget() as EventTarget & { matchMedia?: unknown };
  win.matchMedia = (q: string) => ({ matches: reduced && q === '(prefers-reduced-motion: reduce)' });
  g.document = doc;
  g.window = win;
});

afterEach(async () => {
  mock.timers.reset();
  finish?.();
  await tick();
  delete g.document;
  delete g.window;
});

describe('canAnimatePageTransition', () => {
  it('지원하고 막지 않았으면 true', () => {
    assert.equal(canAnimatePageTransition(), true);
  });

  it('animate 가 없으면 false', () => {
    delete doc.body.animate;
    assert.equal(canAnimatePageTransition(), false);
  });

  it('동작 줄이기면 false', () => {
    reduced = true;
    assert.equal(canAnimatePageTransition(), false);
  });

  it('문서가 숨겨져 있으면 false', () => {
    doc.hidden = true;
    assert.equal(canAnimatePageTransition(), false);
  });
});

describe('runPageTransition', () => {
  it('back 은 애니메이션 없이 바로 이동한다', () => {
    let navigated = 0;
    runPageTransition('back', () => (navigated += 1));
    g.window!.dispatchEvent(new Event(ROUTE_EVENT));
    assert.equal(navigated, 1);
    assert.equal(animations, 0);
  });

  it('forward 는 이동하고 라우트가 커밋되면 새 화면을 슬라이드한다', () => {
    let navigated = 0;
    runPageTransition('forward', () => (navigated += 1));
    assert.equal(navigated, 1);
    assert.equal(animations, 0);
    g.window!.dispatchEvent(new Event(ROUTE_EVENT));
    assert.equal(animations, 1);
  });

  it('진행 중에는 다시 걸리지 않고, 끝나면 다시 걸린다', async () => {
    runPageTransition('forward', () => {});
    g.window!.dispatchEvent(new Event(ROUTE_EVENT));
    assert.equal(canAnimatePageTransition(), false);
    finish();
    await tick();
    assert.equal(canAnimatePageTransition(), true);
  });

  it('커밋이 오지 않으면 시간 상한 뒤 애니메이션 없이 풀린다', () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    runPageTransition('forward', () => {});
    assert.equal(canAnimatePageTransition(), false);
    mock.timers.tick(400);
    assert.equal(canAnimatePageTransition(), true);
    g.window!.dispatchEvent(new Event(ROUTE_EVENT));
    assert.equal(animations, 0);
  });
});
