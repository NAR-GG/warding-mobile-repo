import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';

import {
  getNotificationPermission,
  installBridgeReceiver,
  isSupported,
  notifyScroll,
  requestNavigate,
  requestNotificationPermission,
  setCapabilities,
  setNavVisible,
} from './client';

/**
 * 브리지 클라이언트 회귀 테스트 — Dart `bridge_handler_test.dart` 와 같은 JSON 형식을 지킨다.
 * 웹뷰가 없는 환경(Node)에서 `window.WardingBridge` 만 흉내 낸다.
 */
// `window` 를 통째로 갈아 끼우므로 타입을 느슨하게 본다(DOM 의 `window` 타입과 맞지 않는다).
const g = globalThis as unknown as { window?: Record<string, unknown> };

let sent: unknown[];

beforeEach(() => {
  sent = [];
  g.window = { WardingBridge: { postMessage: (m: string) => sent.push(JSON.parse(m)) } };
  setCapabilities(undefined);
});

afterEach(() => {
  delete g.window;
});

describe('Stage A — 능력이 있어야 나간다', () => {
  it('scroll 은 능력이 없으면 아무것도 보내지 않는다(구앱 폴백)', () => {
    notifyScroll(120);
    assert.deepEqual(sent, []);
  });

  it('scroll 은 능력이 있으면 y 를 반올림·0 이상으로 보낸다', () => {
    setCapabilities(['scroll']);
    notifyScroll(120.6);
    notifyScroll(-5);
    assert.deepEqual(sent, [
      { stage: 'a', type: 'scroll', y: 121 },
      { stage: 'a', type: 'scroll', y: 0 },
    ]);
  });

  it('navVisible 은 지원하면 true 를 돌려주고 메시지를 보낸다', () => {
    setCapabilities(['navVisible']);
    assert.equal(setNavVisible(false), true);
    assert.deepEqual(sent, [{ stage: 'a', type: 'navVisible', visible: false }]);
  });

  it('navVisible 은 지원하지 않으면 false 를 돌려주고 보내지 않는다(바닥 여백 폴백 유지)', () => {
    assert.equal(setNavVisible(false), false);
    assert.deepEqual(sent, []);
  });

  it('웹뷰 밖(브리지 없음)에서는 던지지 않고 false 다', () => {
    delete g.window;
    setCapabilities(['scroll', 'navVisible']);
    assert.doesNotThrow(() => notifyScroll(10));
    assert.equal(setNavVisible(true), false);
  });
});

describe('Stage C — 알림 권한', () => {
  it('조회·요청 봉투가 Dart 가 기대하는 method 이름이다', () => {
    installBridgeReceiver();
    void getNotificationPermission().catch(() => {});
    void requestNotificationPermission().catch(() => {});
    assert.deepEqual(
      sent.map((m) => (m as { method: string }).method),
      ['getNotificationPermission', 'requestNotificationPermission'],
    );
    assert.ok(sent.every((m) => (m as { stage: string }).stage === 'c'));
  });

  it("응답 'granted' 만 granted, 그 밖은 denied 로 본다", async () => {
    installBridgeReceiver();
    const win = g.window as { __wardingReceive?: (raw: string) => void };
    const p1 = getNotificationPermission();
    const id1 = (sent[0] as { id: string }).id;
    win.__wardingReceive?.(JSON.stringify({ id: id1, ok: true, value: 'granted' }));
    assert.equal(await p1, 'granted');

    const p2 = requestNotificationPermission();
    const id2 = (sent[1] as { id: string }).id;
    win.__wardingReceive?.(JSON.stringify({ id: id2, ok: true, value: 'denied' }));
    assert.equal(await p2, 'denied');
  });
});

describe("requestNavigate('login') — 로그인 상태면 먼저 인증을 복구한다", () => {
  const memory = () => {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
    };
  };

  const receive = (payload: unknown) =>
    (g.window as { __wardingReceive?: (raw: string) => void }).__wardingReceive?.(JSON.stringify(payload));

  const boot = (env: { signedIn: boolean; supports: string[] }) => {
    g.window = {
      WardingBridge: { postMessage: (m: string) => sent.push(JSON.parse(m)) },
      sessionStorage: memory(),
      dispatchEvent: () => true,
    };
    installBridgeReceiver();
    receive({ type: 'env', env: { reduceMotion: false, safeAreaTop: 0, safeAreaBottom: 0, ...env } });
  };

  const tick = () => new Promise((r) => setTimeout(r, 0));

  it('로그인 상태 + 능력이 있으면 navigate 대신 refreshAuth 를 보내고, signedOut 이면 그때 이동한다', async () => {
    boot({ signedIn: true, supports: ['refreshAuth'] });
    requestNavigate('login');
    assert.equal(sent.length, 1);
    const req = sent[0] as { stage: string; method: string; serverRejected: boolean; id: string };
    assert.equal(req.stage, 'c');
    assert.equal(req.method, 'refreshAuth');
    assert.equal(req.serverRejected, true);

    receive({ id: req.id, ok: true, value: 'signedOut' });
    await tick();
    assert.deepEqual(sent[1], { stage: 'a', type: 'navigate', route: 'login' });
  });

  it("복구가 'ok' 면 로그인으로 보내지 않는다", async () => {
    boot({ signedIn: true, supports: ['refreshAuth'] });
    requestNavigate('login');
    receive({ id: (sent[0] as { id: string }).id, ok: true, value: 'ok' });
    await tick();
    assert.equal(sent.length, 1);
  });

  it('복구 직후 다시 unauthorized 면 로그인으로 보낸다(무한 복구 방지)', async () => {
    boot({ signedIn: true, supports: ['refreshAuth'] });
    requestNavigate('login');
    receive({ id: (sent[0] as { id: string }).id, ok: true, value: 'ok' });
    await tick();
    requestNavigate('login');
    assert.deepEqual(sent[1], { stage: 'a', type: 'navigate', route: 'login' });
  });

  it('능력이 없거나 비로그인이면 기존대로 곧바로 이동한다', () => {
    boot({ signedIn: true, supports: [] });
    requestNavigate('login');
    assert.deepEqual(sent, [{ stage: 'a', type: 'navigate', route: 'login' }]);

    sent = [];
    boot({ signedIn: false, supports: ['refreshAuth'] });
    requestNavigate('login');
    assert.deepEqual(sent, [{ stage: 'a', type: 'navigate', route: 'login' }]);
  });
});

describe('Stage B — unsupported', () => {
  it('앱이 모른다고 돌려준 메시지는 이후 isSupported 가 false 다', () => {
    g.window = {
      WardingBridge: { postMessage: () => undefined },
      dispatchEvent: () => true,
    };
    installBridgeReceiver();
    const receive = (payload: unknown) =>
      (g.window as { __wardingReceive?: (raw: string) => void }).__wardingReceive?.(JSON.stringify(payload));
    receive({
      type: 'env',
      env: { signedIn: false, reduceMotion: false, safeAreaTop: 0, safeAreaBottom: 0, supports: ['scroll', 'navVisible'] },
    });
    assert.equal(isSupported('scroll'), true);
    receive({ type: 'unsupported', name: 'scroll' });
    assert.equal(isSupported('scroll'), false);
    assert.equal(isSupported('navVisible'), true);
    receive({ type: 'unsupported', name: null });
    assert.equal(isSupported('navVisible'), true);
  });
});
