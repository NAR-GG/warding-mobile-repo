import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { installTabActive } from './tabActive';

function fakeEnv(realHidden = false) {
  let real = realHidden;
  const proto = {};
  Object.defineProperty(proto, 'hidden', { configurable: true, get: () => real });
  Object.defineProperty(proto, 'visibilityState', { configurable: true, get: () => (real ? 'hidden' : 'visible') });
  const events: string[] = [];
  const doc = Object.create(proto) as Document;
  (doc as unknown as { dispatchEvent: (e: Event) => boolean }).dispatchEvent = (e) => {
    events.push(e.type);
    return true;
  };
  const win: { __wardingTabActive?: boolean; __wardingSetTabActive?: (a: boolean) => void } = {};
  return { proto, doc, win, events, setReal: (v: boolean) => (real = v) };
}

describe('installTabActive', () => {
  it('기본은 활성이라 실제 가시성을 그대로 돌려준다', () => {
    const e = fakeEnv(false);
    installTabActive(e.doc, e.win, e.proto);
    assert.equal(e.doc.hidden, false);
    assert.equal(e.doc.visibilityState, 'visible');
    e.setReal(true);
    assert.equal(e.doc.hidden, true);
    assert.equal(e.doc.visibilityState, 'hidden');
  });

  it('비활성으로 알리면 실제로 보여도 hidden 이고 visibilitychange 를 한 번 쏜다', () => {
    const e = fakeEnv(false);
    installTabActive(e.doc, e.win, e.proto);
    e.win.__wardingSetTabActive?.(false);
    assert.equal(e.doc.hidden, true);
    assert.equal(e.doc.visibilityState, 'hidden');
    assert.deepEqual(e.events, ['visibilitychange']);
  });

  it('다시 활성이면 실제 값으로 돌아오고 이벤트를 쏜다', () => {
    const e = fakeEnv(false);
    installTabActive(e.doc, e.win, e.proto);
    e.win.__wardingSetTabActive?.(false);
    e.win.__wardingSetTabActive?.(true);
    assert.equal(e.doc.hidden, false);
    assert.equal(e.doc.visibilityState, 'visible');
    assert.deepEqual(e.events, ['visibilitychange', 'visibilitychange']);
  });

  it('활성인데 실제로 숨겨진 상태(앱 백그라운드)면 계속 hidden 이다', () => {
    const e = fakeEnv(true);
    installTabActive(e.doc, e.win, e.proto);
    e.win.__wardingSetTabActive?.(true);
    assert.equal(e.doc.hidden, true);
    assert.equal(e.doc.visibilityState, 'hidden');
  });

  it('비활성이면 html 에 data-tab-hidden 을 붙이고 활성이면 뗀다', () => {
    const e = fakeEnv(false);
    const attrs = new Set<string>();
    (e.doc as unknown as { documentElement: { toggleAttribute: (n: string, f?: boolean) => boolean } }).documentElement = {
      toggleAttribute: (n, f) => {
        if (f) attrs.add(n);
        else attrs.delete(n);
        return f ?? false;
      },
    };
    installTabActive(e.doc, e.win, e.proto);
    assert.equal(attrs.has('data-tab-hidden'), false);
    e.win.__wardingSetTabActive?.(false);
    assert.equal(attrs.has('data-tab-hidden'), true);
    e.win.__wardingSetTabActive?.(true);
    assert.equal(attrs.has('data-tab-hidden'), false);
  });

  it('같은 값을 다시 알리면 이벤트를 쏘지 않는다', () => {
    const e = fakeEnv(false);
    installTabActive(e.doc, e.win, e.proto);
    e.win.__wardingSetTabActive?.(true);
    e.win.__wardingSetTabActive?.(false);
    e.win.__wardingSetTabActive?.(false);
    assert.deepEqual(e.events, ['visibilitychange']);
  });

  it('설치 전에 네이티브가 false 를 심어 뒀으면 처음부터 비활성이다', () => {
    const e = fakeEnv(false);
    e.win.__wardingTabActive = false;
    installTabActive(e.doc, e.win, e.proto);
    assert.equal(e.doc.hidden, true);
    assert.equal(e.doc.visibilityState, 'hidden');
    assert.deepEqual(e.events, []);
  });

  it('true 로 심어 뒀으면 활성이다', () => {
    const e = fakeEnv(false);
    e.win.__wardingTabActive = true;
    installTabActive(e.doc, e.win, e.proto);
    assert.equal(e.doc.hidden, false);
  });

  it('해제하면 원래 값으로 돌아가고 수신 함수를 지운다', () => {
    const e = fakeEnv(false);
    const off = installTabActive(e.doc, e.win, e.proto);
    e.win.__wardingSetTabActive?.(false);
    off();
    assert.equal(e.doc.hidden, false);
    assert.equal(e.doc.visibilityState, 'visible');
    assert.equal(e.win.__wardingSetTabActive, undefined);
  });

  it('가시성 속성을 못 찾으면 아무것도 건드리지 않는다', () => {
    const e = fakeEnv(false);
    const off = installTabActive(e.doc, e.win, {});
    assert.equal(e.win.__wardingSetTabActive, undefined);
    off();
  });
});
