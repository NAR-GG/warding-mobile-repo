import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';

import {
  call,
  getNativeEnv,
  getPref,
  goBack,
  setBackOverride,
  hasWebDepth,
  installBridgeReceiver,
  isInWebView,
  isSupported,
  markSiteNavigation,
  notifyHeight,
  notifyReady,
  onBroadcast,
  openPhotoViewer,
  pushWebDepth,
  refreshAuth,
  requestNavigate,
  setCapabilities,
  setPref,
  signOut,
  startSiteSession,
  withdraw,
} from './client';

type Win = EventTarget & {
  WardingBridge?: { postMessage: (m: string) => void };
  history: { back: () => void };
  document?: { referrer: string };
  location?: { origin: string; pathname: string; assign: (url: string) => void };
  sessionStorage?: unknown;
  __wardingReceive?: (raw: string) => void;
};

const g = globalThis as unknown as { window?: Win; sessionStorage?: Storage };

let sent: Array<Record<string, unknown>>;
let backs: number;
let store: Map<string, string>;
let uninstall: (() => void) | undefined;

const lastId = () => sent[sent.length - 1]!.id as string;
const respond = (payload: unknown) => g.window!.__wardingReceive!(JSON.stringify(payload));
const tick = () => new Promise<void>((r) => setImmediate(r));

beforeEach(() => {
  sent = [];
  backs = 0;
  store = new Map();
  const win = new EventTarget() as Win;
  win.WardingBridge = { postMessage: (m) => sent.push(JSON.parse(m)) };
  win.history = { back: () => (backs += 1) };
  g.window = win;
  g.sessionStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  } as unknown as Storage;
  setCapabilities(undefined);
  uninstall = installBridgeReceiver();
});

afterEach(() => {
  mock.timers.reset();
  if (g.window) uninstall?.();
  delete g.window;
  delete g.sessionStorage;
});

describe('능력 목록', () => {
  it('설정 전에는 아무것도 지원하지 않고, 설정하면 목록 안의 것만 지원한다', () => {
    assert.equal(isSupported('scroll'), false);
    setCapabilities(['scroll', 'track']);
    assert.equal(isSupported('scroll'), true);
    assert.equal(isSupported('track'), true);
    assert.equal(isSupported('navVisible'), false);
  });

  it('undefined 로 설정하면 빈 목록이다', () => {
    setCapabilities(['scroll']);
    setCapabilities(undefined);
    assert.equal(isSupported('scroll'), false);
  });
});

describe('isInWebView / Stage A 알림', () => {
  it('채널이 있으면 true, window 가 없거나 채널이 없으면 false', () => {
    assert.equal(isInWebView(), true);
    delete g.window!.WardingBridge;
    assert.equal(isInWebView(), false);
    delete g.window;
    assert.equal(isInWebView(), false);
  });

  it('height 는 올림해서 보낸다', () => {
    notifyHeight(100.2);
    notifyHeight(100);
    assert.deepEqual(sent, [
      { stage: 'a', type: 'height', height: 101 },
      { stage: 'a', type: 'height', height: 100 },
    ]);
  });

  it('ready 는 시각을 그대로 보낸다', () => {
    notifyReady(1234);
    assert.deepEqual(sent, [{ stage: 'a', type: 'ready', at: 1234 }]);
  });

  it('일반 라우트 navigate 는 능력과 무관하게 바로 나간다', () => {
    requestNavigate('/foo');
    assert.deepEqual(sent, [{ stage: 'a', type: 'navigate', route: '/foo' }]);
  });

  it('채널이 없으면 던지지 않고 아무것도 안 한다', () => {
    delete g.window!.WardingBridge;
    assert.doesNotThrow(() => {
      notifyHeight(1);
      notifyReady(1);
      requestNavigate('/x');
    });
    assert.deepEqual(sent, []);
  });
});

describe('웹 깊이와 goBack', () => {
  it('깊이가 없으면 hasWebDepth 는 false 다', () => {
    assert.equal(hasWebDepth(), false);
  });

  it('push 하면 1 씩 늘어난다', () => {
    pushWebDepth();
    assert.equal(store.get('warding:webview:depth'), '1');
    pushWebDepth();
    assert.equal(store.get('warding:webview:depth'), '2');
    assert.equal(hasWebDepth(), true);
  });

  it('깨진 저장값(음수·NaN·문자열)은 깊이 0 으로 본다', () => {
    for (const v of ['-3', 'abc', '0', 'NaN', '']) {
      store.set('warding:webview:depth', v);
      assert.equal(hasWebDepth(), false, v);
    }
    store.set('warding:webview:depth', 'abc');
    pushWebDepth();
    assert.equal(store.get('warding:webview:depth'), '1');
  });

  it('깊이가 있으면 깊이를 줄이고 history.back 만 한다(네이티브에 알리지 않음)', () => {
    store.set('warding:webview:depth', '2');
    goBack();
    assert.equal(store.get('warding:webview:depth'), '1');
    assert.equal(backs, 1);
    assert.deepEqual(sent, []);
  });

  it('재지정이 있으면 깊이·history·네이티브를 건드리지 않고 그것만 부른다', () => {
    store.set('warding:webview:depth', '1');
    let called = 0;
    setBackOverride(() => {
      called += 1;
    });
    goBack();
    setBackOverride(null);
    assert.equal(called, 1);
    assert.equal(store.get('warding:webview:depth'), '1');
    assert.equal(backs, 0);
    assert.deepEqual(sent, []);
  });

  it('깊이가 0 이면 네이티브에 back 을 보내고 history 는 건드리지 않는다', () => {
    goBack();
    assert.deepEqual(sent, [{ stage: 'a', type: 'back' }]);
    assert.equal(backs, 0);
  });

  it('깊이도 채널도 없으면 history.back 으로 폴백한다', () => {
    delete g.window!.WardingBridge;
    goBack();
    assert.equal(backs, 1);
  });

  it('브라우저에서 외부(검색)에서 들어왔으면 history.back 대신 홈으로 간다', () => {
    delete g.window!.WardingBridge;
    const assigned: string[] = [];
    g.window!.document = { referrer: 'https://www.google.com/' };
    g.window!.location = { origin: 'https://warding.kr', pathname: '/community/1', assign: (u) => void assigned.push(u) };
    goBack();
    assert.deepEqual(assigned, ['/home']);
    assert.equal(backs, 0);
  });

  it('리퍼러가 없거나 영어 경로면 언어 접두사를 지킨 홈으로 간다', () => {
    delete g.window!.WardingBridge;
    const assigned: string[] = [];
    g.window!.document = { referrer: '' };
    g.window!.location = { origin: 'https://warding.kr', pathname: '/en/community/1', assign: (u) => void assigned.push(u) };
    goBack();
    assert.deepEqual(assigned, ['/en/home']);
  });

  it('같은 사이트에서 들어왔으면 history.back 을 쓴다', () => {
    delete g.window!.WardingBridge;
    const assigned: string[] = [];
    g.window!.document = { referrer: 'https://warding.kr/community' };
    g.window!.location = { origin: 'https://warding.kr', pathname: '/community/1', assign: (u) => void assigned.push(u) };
    goBack();
    assert.equal(backs, 1);
    assert.deepEqual(assigned, []);
  });

  it('외부에서 들어온 뒤 사이트 안에서 이동했으면 history.back 을 쓰고, 되돌아와 처음 화면이 되면 홈으로 간다', () => {
    delete g.window!.WardingBridge;
    const assigned: string[] = [];
    g.window!.document = { referrer: 'https://www.google.com/' };
    g.window!.location = { origin: 'https://warding.kr', pathname: '/community/2', assign: (u) => void assigned.push(u) };
    markSiteNavigation('forward');
    goBack();
    assert.equal(backs, 1);
    assert.deepEqual(assigned, []);
    markSiteNavigation('back');
    goBack();
    assert.equal(backs, 1);
    assert.deepEqual(assigned, ['/home']);
  });

  it('외부에서 새로 진입하면 이전 이동 횟수를 지우고, 같은 사이트 진입이면 유지한다', () => {
    g.window!.location = { origin: 'https://warding.kr', pathname: '/community/1', assign: () => {} };
    markSiteNavigation('forward');
    g.window!.document = { referrer: 'https://warding.kr/community' };
    startSiteSession();
    assert.equal(store.get('warding:web:site-navs'), '1');
    g.window!.document = { referrer: 'https://www.google.com/' };
    startSiteSession();
    assert.equal(store.get('warding:web:site-navs'), '0');
  });

  it('이동 횟수는 0 아래로 내려가지 않는다', () => {
    markSiteNavigation('back');
    markSiteNavigation('forward');
    assert.equal(store.get('warding:web:site-navs'), '1');
  });

  it('window 가 없으면 아무것도 하지 않는다', () => {
    delete g.window;
    assert.doesNotThrow(() => goBack());
  });

  it('sessionStorage 가 없으면 깊이는 항상 0 이다', () => {
    delete g.sessionStorage;
    pushWebDepth();
    assert.equal(hasWebDepth(), false);
    assert.equal(store.size, 0);
  });
});

describe('call 요청·응답', () => {
  it('봉투에 stage c 와 증가하는 id 를 싣는다', () => {
    void signOut().catch(() => {});
    void withdraw().catch(() => {});
    assert.equal(sent[0]!.stage, 'c');
    assert.equal(sent[0]!.method, 'signOut');
    assert.equal(sent[1]!.method, 'withdraw');
    assert.notEqual(sent[0]!.id, sent[1]!.id);
    assert.match(String(sent[0]!.id), /^c\d+$/);
    respond({ id: sent[0]!.id, ok: true, value: null });
    respond({ id: sent[1]!.id, ok: true, value: null });
  });

  it('채널이 없으면 즉시 거부한다', async () => {
    delete g.window!.WardingBridge;
    await assert.rejects(() => call({ method: 'signOut' }), { message: '브리지 없음' });
    assert.deepEqual(sent, []);
  });

  it('ok 응답은 value 로 이행한다', async () => {
    const p = call({ method: 'signOut' });
    respond({ id: lastId(), ok: true, value: { a: 1 } });
    assert.deepEqual(await p, { a: 1 });
  });

  it('실패 응답은 error 메시지로 거부한다', async () => {
    const p = call({ method: 'signOut' });
    respond({ id: lastId(), ok: false, error: 'nope' });
    await assert.rejects(() => p, { message: 'nope' });
  });

  it('모르는 id 의 응답은 무시한다', async () => {
    const p = call({ method: 'signOut' });
    respond({ id: 'zzz', ok: true, value: 1 });
    respond({ id: lastId(), ok: true, value: 2 });
    assert.equal(await p, 2);
  });

  it('같은 응답이 두 번 와도 첫 번째만 유효하다', async () => {
    const p = call({ method: 'signOut' });
    const id = lastId();
    respond({ id, ok: true, value: 1 });
    respond({ id, ok: false, error: 'late' });
    assert.equal(await p, 1);
  });

  it('10초 안에 응답이 없으면 시간 초과로 거부한다', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    const p = call({ method: 'signOut' });
    const id = lastId();
    mock.timers.tick(9_999);
    let settled = false;
    p.then(
      () => (settled = true),
      () => (settled = true),
    );
    await tick();
    assert.equal(settled, false);
    mock.timers.tick(1);
    await assert.rejects(() => p, { message: '응답 시간 초과' });
    respond({ id, ok: true, value: 1 });
  });

  it('응답이 오면 타임아웃 타이머가 정리된다', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    const p = call({ method: 'signOut' });
    respond({ id: lastId(), ok: true, value: 1 });
    await p;
    mock.timers.tick(20_000);
    await tick();
  });
});

describe('call 래퍼', () => {
  it('openPhotoViewer', () => {
    void openPhotoViewer(['a', 'b'], 1).catch(() => {});
    assert.deepEqual({ ...sent[0], id: undefined }, {
      stage: 'c',
      id: undefined,
      method: 'openPhotoViewer',
      urls: ['a', 'b'],
      index: 1,
    });
    respond({ id: lastId(), ok: true, value: null });
  });

  it('getPref 는 값을 문자열로 바꾼다', async () => {
    const p = getPref('k');
    assert.equal(sent[0]!.method, 'getPref');
    assert.equal(sent[0]!.key, 'k');
    respond({ id: lastId(), ok: true, value: 5 });
    assert.equal(await p, '5');
  });

  it('setPref 는 key·value 를 싣는다', async () => {
    const p = setPref('k', 'v');
    assert.equal(sent[0]!.method, 'setPref');
    assert.equal(sent[0]!.key, 'k');
    assert.equal(sent[0]!.value, 'v');
    respond({ id: lastId(), ok: true, value: 'ok' });
    assert.equal(await p, 'ok');
  });

  it("refreshAuth 는 'ok' 만 ok, 그 밖은 signedOut 이고 serverRejected 를 싣는다", async () => {
    const a = refreshAuth(true);
    assert.equal(sent[0]!.method, 'refreshAuth');
    assert.equal(sent[0]!.serverRejected, true);
    respond({ id: lastId(), ok: true, value: 'ok' });
    assert.equal(await a, 'ok');
    const b = refreshAuth(false);
    assert.equal(sent[1]!.serverRejected, false);
    respond({ id: lastId(), ok: true, value: 'signedOut' });
    assert.equal(await b, 'signedOut');
    const c = refreshAuth(false);
    respond({ id: lastId(), ok: true, value: 'garbage' });
    assert.equal(await c, 'signedOut');
  });
});

describe('installBridgeReceiver / onBroadcast', () => {
  it('window 가 없으면 no-op 해제 함수를 돌려준다', () => {
    delete g.window;
    const off = installBridgeReceiver();
    assert.equal(typeof off, 'function');
    assert.doesNotThrow(off);
  });

  it('해제하면 수신 함수가 지워진다', () => {
    assert.equal(typeof g.window!.__wardingReceive, 'function');
    uninstall!();
    uninstall = undefined;
    assert.equal(g.window!.__wardingReceive, undefined);
  });

  it('깨진 JSON·비객체·null 은 무시한다', () => {
    const events: string[] = [];
    g.window!.addEventListener('warding:unsupported', () => events.push('x'));
    for (const raw of ['not json', '5', 'null', '"s"', 'true']) {
      assert.doesNotThrow(() => g.window!.__wardingReceive!(raw), raw);
    }
    assert.deepEqual(events, []);
  });

  it('type 이 문자열이 아닌 객체는 이벤트를 만들지 않는다', () => {
    let n = 0;
    g.window!.addEventListener('warding:undefined', () => (n += 1));
    g.window!.__wardingReceive!('{}');
    g.window!.__wardingReceive!('{"type":5}');
    assert.equal(n, 0);
  });

  it('브로드캐스트는 warding:<type> 이벤트의 detail 로 나간다', () => {
    const got: unknown[] = [];
    const off = onBroadcast('unsupported', (m) => got.push(m));
    respond({ type: 'unsupported', name: null });
    assert.deepEqual(got, [{ type: 'unsupported', name: null }]);
    off();
    respond({ type: 'unsupported', name: null });
    assert.equal(got.length, 1);
  });

  it('unsupported 메시지도 전달된다', () => {
    const got: unknown[] = [];
    onBroadcast('unsupported', (m) => got.push(m))();
    const off = onBroadcast('unsupported', (m) => got.push(m));
    respond({ type: 'unsupported', name: 'scroll' });
    off();
    assert.deepEqual(got, [{ type: 'unsupported', name: 'scroll' }]);
  });

  it('env 를 받으면 능력·환경이 갱신되고 이후 구독자는 마지막 env 를 즉시 받는다', () => {
    const env = { signedIn: true, reduceMotion: false, safeAreaTop: 1, safeAreaBottom: 2, supports: ['scroll'] };
    respond({ type: 'env', env });
    assert.equal(isSupported('scroll'), true);
    assert.deepEqual(getNativeEnv(), env);

    const got: unknown[] = [];
    const off = onBroadcast('env', (m) => got.push(m));
    assert.deepEqual(got, [{ type: 'env', env }]);
    respond({ type: 'env', env: { ...env, signedIn: false, supports: undefined } });
    assert.equal(got.length, 2);
    assert.equal(isSupported('scroll'), false);
    assert.equal(getNativeEnv()!.signedIn, false);
    off();
  });

  it('env 가 아닌 타입은 구독 즉시 호출하지 않는다', () => {
    respond({ type: 'env', env: { signedIn: true, reduceMotion: false, safeAreaTop: 0, safeAreaBottom: 0 } });
    const got: unknown[] = [];
    const off = onBroadcast('unsupported', (m) => got.push(m));
    assert.deepEqual(got, []);
    off();
  });

  it('window 가 없으면 onBroadcast 는 no-op 해제 함수다', () => {
    delete g.window;
    const off = onBroadcast('env', () => assert.fail('호출되면 안 된다'));
    assert.doesNotThrow(off);
  });
});
