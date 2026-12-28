'use client';

import {
  CHANNEL,
  EVENT_PREFIX,
  type BroadcastMessage,
  type CallRequest,
  type CallResponse,
  type HapticStyle,
  type NativeEnv,
  type OutgoingMessage,
} from './protocol';
import type { AnalyticsEventName, TrackProps } from './analyticsNames';
import { runPageTransition } from './pageTransition';
import { claimRecoverAttempt } from './recoverGate';

/**
 * 브리지 클라이언트. 웹뷰 밖(일반 브라우저)에서는 전부 무해하게 동작한다.
 *
 * 같은 URL 을 브라우저로도 열 수 있어야 하므로, 브리지가 없을 때 던지지
 * 않는다 — Stage A 는 조용히 무시하고, Stage C 는 실패를 돌려준다.
 */

/** 브리지 없는 브라우저에서 앱 전용 동작이 불렸다는 신호 — `shared/app-only` 의 모달이 받는다. */
export const APP_ONLY_EVENT = 'warding:app-only';

type Channel = { postMessage(message: string): void };

declare global {
  interface Window {
    [CHANNEL]?: Channel;
    /** 네이티브가 Stage B·C 응답을 넣을 때 부르는 함수. */
    __wardingReceive?: (raw: string) => void;
  }
}

const channel = (): Channel | undefined =>
  typeof window === 'undefined' ? undefined : window[CHANNEL];

/** 웹뷰 안에서 열렸는지. 브리지 객체 존재로 판별한다. */
export const isInWebView = (): boolean => channel() !== undefined;

/**
 * 네이티브가 선언한 능력 목록. Stage B `env` 로 온다.
 *
 * 아직 안 받았으면 null 이다 — "모른다" 와 "없다" 는 다르다. 모를 때
 * [isSupported] 가 false 를 주므로 웹 폴백으로 떨어진다.
 */
let capabilities: string[] | null = null;

/** 마지막으로 받은 환경. 아직 못 받았으면 null. */
let lastEnv: NativeEnv | null = null;

/** 마지막으로 받은 네이티브 환경(없으면 null). 구독 전에 도착한 `env` 를 놓치지 않으려고 둔다. */
export const getNativeEnv = (): NativeEnv | null => lastEnv;

/** @internal 브로드캐스트 수신기가 채운다. */
export const setCapabilities = (next: string[] | undefined): void => {
  capabilities = next ?? [];
};

/**
 * 이 앱이 해당 브리지 기능을 처리할 수 있는가.
 *
 * **웹은 배포 즉시 전원에게 가지만 앱은 스토어 심사와 사용자 업데이트를
 * 기다린다.** 새 브리지 기능을 쓰기 전에 반드시 묻고, 아니면 **웹 자체
 * 구현으로 그린다** — 조사한 네 사례(Hotwire Native · 토스 · 당근
 * metabridge · Capacitor)가 모두 이 모양이고, 메서드명에 `v2` 를 붙이는
 * 곳은 없었다.
 *
 * **기본값이 웹 폴백이다**(Hotwire 의 핵심 규칙). 모르면 false 라, 구버전
 * 앱도 새 웹도 자동으로 안전한 쪽으로 떨어진다.
 *
 * ```ts
 * if (isSupported('scroll')) notifyScroll(window.scrollY);
 * ```
 */
export const isSupported = (name: string): boolean =>
  capabilities !== null && capabilities.includes(name);

const removeCapability = (name: string): void => {
  if (capabilities === null) return;
  capabilities = capabilities.filter((c) => c !== name);
};

function send(message: OutgoingMessage): boolean {
  const c = channel();
  if (!c) return false;
  c.postMessage(JSON.stringify(message));
  return true;
}

// ── Stage A ──────────────────────────────────────────────

/** 본문 높이를 알린다. 소수점은 올려서 잘림을 막는다. */
export const notifyHeight = (height: number): void => {
  send({ stage: 'a', type: 'height', height: Math.ceil(height) });
};

/** 첫 페인트 완료를 알린다. */
export const notifyReady = (at: number): void => {
  send({ stage: 'a', type: 'ready', at });
};

/**
 * 네이티브 화면으로 이동을 요청한다.
 *
 * **`login` 은 먼저 인증 복구를 시도한다.** 좋아요·댓글·구독 같은 동작이 `unauthorized` 를 받으면
 * 호출부가 로그인으로 보내는데, 네이티브가 로그인 상태(`env.signedIn`)라면 거의 항상 쿠키의 access
 * token 만료다 — 로그인 화면으로 쫓아내는 대신 토큰을 갱신하고 쿠키를 다시 심은 뒤 사용자가 다시
 * 누르게 한다. 복구 직후(`RECOVER_WINDOW_MS` 안)에 또 `unauthorized` 면 진짜 거부이므로 로그인으로
 * 보낸다. 네이티브도 비로그인이거나 구앱(능력 없음)이면 기존대로 곧바로 이동한다.
 */
export const requestNavigate = (route: string): void => {
  // 브리지 없는 브라우저 — 로그인은 앱에서만 된다. 앱 설치 QR 을 띄운다(`shared/app-only`).
  if (route === 'login' && !channel()) {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(APP_ONLY_EVENT));
    return;
  }
  if (route === 'login' && recoverBeforeLogin()) return;
  send({ stage: 'a', type: 'navigate', route });
};

let recoveringForLogin = false;

/** 복구를 시작했으면 true(이동은 복구 결과에 따라 보낸다). 시작하지 않으면 false. */
function recoverBeforeLogin(): boolean {
  const env = lastEnv;
  if (!env?.signedIn || !isSupported('refreshAuth')) return false;
  if (recoveringForLogin) return true;
  let store: Storage | undefined;
  try {
    store = window.sessionStorage;
  } catch {
    store = undefined;
  }
  if (!claimRecoverAttempt(store, 'action')) return false;

  recoveringForLogin = true;
  refreshAuth(true)
    .then((result) => {
      if (result === 'signedOut') send({ stage: 'a', type: 'navigate', route: 'login' });
    })
    .catch(() => send({ stage: 'a', type: 'navigate', route: 'login' }))
    .finally(() => {
      recoveringForLogin = false;
    });
  return true;
}

/**
 * 본문 스크롤 위치를 알린다 — 네이티브가 하단 네비를 줄이거나 되돌린다. 지원하지 않는 앱(능력 `scroll`
 * 없음)이나 브라우저에서는 아무것도 하지 않는다.
 */
export const notifyScroll = (y: number): void => {
  if (!isSupported('scroll')) return;
  send({ stage: 'a', type: 'scroll', y: Math.max(0, Math.round(y)) });
};

/**
 * 하단 네비 표시를 바꾼다. 지원하면 true 를 돌려준다 — 호출부는 true 일 때만 네비가 사라졌다고 믿고
 * 바닥 여백을 줄인다(구앱은 false 라 기존 여백 폴백이다).
 */
export const setNavVisible = (visible: boolean): boolean => {
  if (!isSupported('navVisible')) return false;
  return send({ stage: 'a', type: 'navVisible', visible });
};

/**
 * 네이티브 Analytics 로 이벤트를 넘긴다. 지원하지 않는 앱(능력 `track` 없음)이나 브라우저에서는 아무것도
 * 하지 않고 false 를 돌려준다. 값이 없는(undefined) 프로퍼티는 키째 뺀다.
 */
export const track = (event: AnalyticsEventName, props: TrackProps = {}): boolean => {
  if (!isSupported('track')) return false;
  const clean: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(props)) {
    if (value !== undefined) clean[key] = value;
  }
  return send({ stage: 'a', type: 'track', event, props: clean });
};

/**
 * 햅틱을 울린다. 지원하지 않는 앱(능력 `haptic` 없음)이나 브라우저에서는 아무것도 하지 않는다.
 */
export const haptic = (style: HapticStyle = 'selection'): void => {
  if (!isSupported('haptic')) return;
  send({ stage: 'a', type: 'haptic', style });
};

/**
 * 뒤로가기.
 *
 * **웹 히스토리가 먼저다.** 목록 → 상세처럼 웹 안에서 이동한 경우 네이티브
 * 스택에는 아무것도 쌓이지 않아서, 네이티브에 맡기면 `maybePop()` 이 되돌릴
 * 화면을 못 찾아 **아무 일도 일어나지 않는다**(실측으로 겪었다 — 탭 화면은
 * `pushReplacement` 로 열려 스택이 비어 있다).
 *
 * 웹에서 되돌아갈 곳이 없을 때만 네이티브에 넘긴다. 그때는 이 화면이
 * 네이티브가 push 한 첫 화면이므로 `maybePop()` 이 맞게 동작한다.
 *
 * **깊이를 `sessionStorage` 에 센다.** 모듈 변수로는 안 된다 — `<a href>` 가
 * 전체 로드라 값이 날아간다. `history.length` 도 못 쓴다: 웹뷰 세션이 1 에서
 * 시작한다는 보장이 없다.
 */
const DEPTH_KEY = 'warding:webview:depth';

const depth = (): number => {
  if (typeof sessionStorage === 'undefined') return 0;
  const n = Number(sessionStorage.getItem(DEPTH_KEY) ?? '0');
  return Number.isFinite(n) && n > 0 ? n : 0;
};

const setDepth = (n: number): void => {
  if (typeof sessionStorage === 'undefined') return;
  sessionStorage.setItem(DEPTH_KEY, String(Math.max(0, n)));
};

/**
 * 웹 내부 이동 한 단계를 기록한다.
 *
 * 링크를 눌러 다른 화면으로 갈 때 호출한다 — 그래야 뒤로가기가 네이티브가
 * 아니라 웹 히스토리를 되돌린다.
 */
export const pushWebDepth = (): void => setDepth(depth() + 1);

/** 웹 안에서 한 단계 이상 들어왔는가 — 탭 웹뷰 안에서 열린 화면이면 true(탭 루트가 아닌데 깊이 0 이면 네이티브가 push 한 단독 화면). */
export const hasWebDepth = (): boolean => depth() > 0;

let backOverride: (() => void) | null = null;

export const setBackOverride = (fn: (() => void) | null): void => {
  backOverride = fn;
};

export const goBack = (): void => back(true);

/**
 * 네이티브 가장자리 스와이프가 이미 화면을 밀어낸 뒤의 뒤로가기 — 웹의 역방향 전환을 또 하지 않는다.
 * 클릭 핸들러로 바로 넘기는 [goBack] 이 이벤트를 인자로 받지 않게 따로 둔다.
 */
export const goBackFromSwipe = (): void => back(false);

const back = (animate: boolean): void => {
  if (typeof window === 'undefined') return;

  if (backOverride !== null) {
    backOverride();
    return;
  }

  if (depth() > 0) {
    setDepth(depth() - 1);
    // 네이티브 pop 과 같은 역방향 슬라이드(`pageTransition.ts`).
    // 네이티브 스와이프가 이미 화면을 밀어냈으면(`animate: false`) 전환을 또 하지 않는다.
    if (animate) runPageTransition('back', () => window.history.back());
    else window.history.back();
    return;
  }

  // 웹에서 되돌아갈 곳이 없다 — 네이티브 스택을 되돌린다.
  if (send({ stage: 'a', type: 'back' })) return;
  if (siteNavigations() === 0 && cameFromOutside()) {
    window.location.assign(browserHome());
    return;
  }
  window.history.back();
};

const SITE_NAV_KEY = 'warding:web:site-navs';

const siteNavigations = (): number => {
  if (typeof sessionStorage === 'undefined') return 0;
  const n = Number(sessionStorage.getItem(SITE_NAV_KEY) ?? '0');
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export const markSiteNavigation = (direction: 'forward' | 'back'): void => {
  if (typeof sessionStorage === 'undefined') return;
  const next = Math.max(0, siteNavigations() + (direction === 'forward' ? 1 : -1));
  sessionStorage.setItem(SITE_NAV_KEY, String(next));
};

export const startSiteSession = (): void => {
  if (typeof sessionStorage === 'undefined' || typeof window === 'undefined') return;
  if (cameFromOutside()) sessionStorage.setItem(SITE_NAV_KEY, '0');
};

const cameFromOutside = (): boolean => {
  const referrer = window.document?.referrer;
  const origin = window.location?.origin;
  if (referrer === undefined || origin === undefined) return false;
  try {
    return new URL(referrer).origin !== origin;
  } catch {
    return true;
  }
};

const browserHome = (): string => `${window.location.pathname.match(/^\/(en|vi)(?=\/|$)/)?.[0] ?? ''}/home`;

// ── Stage C — 요청·응답 ──────────────────────────────────

type Pending = {
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

const pending = new Map<string, Pending>();
let seq = 0;

/** 응답을 기다리는 최대 시간. 네이티브가 조용히 죽어도 영원히 걸리지 않게 한다. */
const CALL_TIMEOUT_MS = 10_000;

function settle(res: CallResponse): void {
  const p = pending.get(res.id);
  if (!p) return;
  pending.delete(res.id);
  clearTimeout(p.timer);
  if (res.ok) p.resolve(res.value);
  else p.reject(new Error(res.error));
}

/**
 * 네이티브 기능을 부르고 결과를 기다린다.
 *
 * 웹뷰 밖에서는 즉시 실패한다 — 호출부가 `catch` 로 대체 동작(새 탭 열기 등)을
 * 고르게 한다.
 */
export function call(request: CallRequest): Promise<unknown> {
  const c = channel();
  if (!c) return Promise.reject(new Error('브리지 없음'));

  seq += 1;
  const id = `c${seq}`;

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('응답 시간 초과'));
    }, CALL_TIMEOUT_MS);

    pending.set(id, { resolve, reject, timer });
    c.postMessage(JSON.stringify({ stage: 'c', id, ...request }));
  });
}

/** 사진 전체화면 뷰어를 연다. 네이티브가 스와이프·줌을 맡는다. */
export const openPhotoViewer = (urls: string[], index: number): Promise<unknown> =>
  call({ method: 'openPhotoViewer', urls, index });

/**
 * 로그아웃을 네이티브에 맡긴다. 성공하면 화면이 사라지므로 응답을 못 받을
 * 수도 있다 — 호출부는 성공 후 처리를 두지 않는다.
 */
export const signOut = (): Promise<unknown> => call({ method: 'signOut' });

/** 회원탈퇴를 네이티브에 맡긴다. 실패하면 reject — 호출부가 안내를 띄운다. */
export const withdraw = (): Promise<unknown> => call({ method: 'withdraw' });

/** 기기 설정을 읽는다. 모르는 키면 reject. */
export const getPref = (key: string): Promise<string> =>
  call({ method: 'getPref', key }).then((v) => String(v));

/** 기기 설정을 쓴다. 모르는 키·값이면 reject. */
export const setPref = (key: string, value: string): Promise<unknown> =>
  call({ method: 'setPref', key, value });

/** 알림 권한이 허용됐는가. 지원하지 않거나 실패하면 reject — 호출부가 허용으로 본다(배너를 안 띄운다). */
export const getNotificationPermission = (): Promise<'granted' | 'denied'> =>
  call({ method: 'getNotificationPermission' }).then((v) => (v === 'granted' ? 'granted' : 'denied'));

/** 알림 권한을 요청한다. 영구 거부면 네이티브가 앱 설정을 연다. */
export const requestNotificationPermission = (): Promise<'granted' | 'denied'> =>
  call({ method: 'requestNotificationPermission' }).then((v) => (v === 'granted' ? 'granted' : 'denied'));

/**
 * 인증 복구를 네이티브에 요청한다(토큰 갱신 + 쿠키 재적용). `'ok'` 면 서버 데이터를 다시 받으면 되고
 * `'signedOut'` 이면 로그인이 필요하다. 지원하지 않으면 reject — 호출부가 기존 안내로 떨어진다.
 */
export const refreshAuth = (serverRejected: boolean): Promise<'ok' | 'signedOut'> =>
  call({ method: 'refreshAuth', serverRejected }).then((v) => (v === 'ok' ? 'ok' : 'signedOut'));

// ── Stage B — 네이티브 브로드캐스트 수신 ──────────────────

/**
 * 네이티브가 부르는 진입점을 설치한다.
 *
 * Stage B(브로드캐스트)와 Stage C 응답이 **같은 함수로 들어온다** — 네이티브가
 * JS 를 실행할 통로는 하나뿐이라, 봉투에 `id` 가 있으면 응답, 없으면
 * 브로드캐스트로 가른다.
 *
 * 브로드캐스트는 DOM 커스텀 이벤트로 다시 뿌린다. 구독자가 여럿일 수 있고
 * (화면·헤더·배너), 각자 `addEventListener` 로 붙었다 떨어지는 게 자연스럽다.
 */
export function installBridgeReceiver(): () => void {
  if (typeof window === 'undefined') return () => {};

  window.__wardingReceive = (raw: string) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // 네이티브가 깨진 문자열을 보내도 페이지를 죽이지 않는다.
      return;
    }
    if (typeof parsed !== 'object' || parsed === null) return;

    if ('id' in parsed) {
      settle(parsed as CallResponse);
      return;
    }

    const msg = parsed as BroadcastMessage;
    if (typeof msg.type !== 'string') return;

    // 능력 목록은 이벤트로 뿌리기 전에 먼저 기록한다 — 구독자가 그걸 보고
    // 바로 분기할 수 있어야 한다.
    if (msg.type === 'env') {
      setCapabilities(msg.env.supports);
      lastEnv = msg.env;
      lastEnvMsg = msg;
    }

    if (msg.type === 'unsupported' && typeof msg.name === 'string') {
      removeCapability(msg.name);
    }

    window.dispatchEvent(new CustomEvent(`${EVENT_PREFIX}${msg.type}`, { detail: msg }));
  };

  return () => {
    delete window.__wardingReceive;
  };
}

/**
 * 마지막으로 받은 `env`. 브로드캐스트는 한 번 오고 끝이라, 그 뒤에 마운트(하이드레이션·화면 전환)하는
 * 구독자는 영영 못 받는다 — 앱 버전·네비 유무가 비어 보이는 문제를 e2e(WebKit)가 잡았다. 그래서
 * `env` 는 구독하는 즉시 마지막 값을 한 번 다시 준다.
 */
let lastEnvMsg: Extract<BroadcastMessage, { type: 'env' }> | null = null;

/** Stage B 구독. 해제 함수를 돌려준다. `env` 는 이미 받은 값이 있으면 구독 즉시 한 번 전달한다. */
export function onBroadcast<T extends BroadcastMessage['type']>(
  type: T,
  handler: (message: Extract<BroadcastMessage, { type: T }>) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (e: Event) => {
    handler((e as CustomEvent).detail);
  };
  window.addEventListener(`${EVENT_PREFIX}${type}`, listener);
  if (type === 'env' && lastEnvMsg !== null) {
    handler(lastEnvMsg as Extract<BroadcastMessage, { type: T }>);
  }
  return () => window.removeEventListener(`${EVENT_PREFIX}${type}`, listener);
}

export type { NativeEnv };
