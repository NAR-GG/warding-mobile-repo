import type { Page } from '@playwright/test';

/**
 * 가짜 `window.WardingBridge` — 네이티브(Flutter 웹뷰)를 대신한다.
 *
 * 규약은 `src/shared/bridge/protocol.ts` 가 계약이다. 여기서는 웹이 보내는 모든 메시지(Stage A·C)를
 * 기록하고, Stage C 요청에 응답하며, Stage B `env` 를 페이지가 뜨면 한 번 뿌린다.
 * 기록은 `bridgeMessages()` 로 읽어 호출을 단언한다. 기록은 sessionStorage 에 쌓여 페이지 이동을 넘는다.
 */
export type BridgeOptions = {
  /** `false` 면 브리지를 아예 심지 않는다 — 일반 브라우저에서 열린 경우. */
  enabled?: boolean;
  /** 네이티브가 선언하는 능력. 기본은 `kBridgeCapabilities` 전체. */
  supports?: string[];
  hasBottomNav?: boolean;
  signedIn?: boolean;
  /** `getPref` 응답. 없는 키는 빈 문자열. */
  prefs?: Record<string, string>;
  notificationPermission?: 'granted' | 'denied';
  /** `requestNotificationPermission` 이 돌려줄 값. */
  requestPermissionResult?: 'granted' | 'denied';
  /** 이 메서드는 실패(reject)로 응답한다. */
  failMethods?: string[];
  /** `env` 를 아예 안 보낸다(구버전 앱 흉내). */
  skipEnv?: boolean;
};

export const ALL_CAPABILITIES = [
  'height',
  'ready',
  'navigate',
  'back',
  'scroll',
  'navVisible',
  'openPhotoViewer',
  'getNotificationPermission',
  'requestNotificationPermission',
  'signOut',
  'withdraw',
  'getPref',
  'setPref',
  'track',
];

export type BridgeMessage = {
  stage: 'a' | 'c';
  type?: string;
  method?: string;
  id?: string;
  [k: string]: unknown;
};

export async function installBridge(page: Page, opts: BridgeOptions = {}): Promise<void> {
  if (opts.enabled === false) return;
  const cfg = {
    supports: opts.supports ?? ALL_CAPABILITIES,
    hasBottomNav: opts.hasBottomNav ?? false,
    signedIn: opts.signedIn ?? true,
    // 네이티브 `kWebPrefs` 의 기본값 — 실제 앱은 키가 있으면 항상 값을 돌려준다.
    prefs: { calendarWeekStart: 'monday', spoilerPrevention: 'false', appLanguage: 'ko', matchListFilter: '', mypageTeamBannerTapped: 'false', ...(opts.prefs ?? {}) },
    notificationPermission: opts.notificationPermission ?? 'granted',
    requestPermissionResult: opts.requestPermissionResult ?? 'granted',
    failMethods: opts.failMethods ?? [],
    skipEnv: opts.skipEnv ?? false,
  };
  await page.addInitScript((c) => {
    const w = window as unknown as Record<string, any>;
    const KEY = '__e2eBridgeLog';
    const PREFS = '__e2ePrefs';
    const read = (k: string, d: any): any => {
      try {
        return JSON.parse(sessionStorage.getItem(k) ?? '') ?? d;
      } catch {
        return d;
      }
    };
    const push = (m: unknown) => {
      const log = read(KEY, []);
      log.push(m);
      sessionStorage.setItem(KEY, JSON.stringify(log));
    };
    const respond = (id: string, ok: boolean, payload: unknown) => {
      const send = () => {
        if (typeof w.__wardingReceive === 'function') {
          w.__wardingReceive(
            JSON.stringify(ok ? { id, ok: true, value: payload } : { id, ok: false, error: String(payload) }),
          );
        } else setTimeout(send, 20);
      };
      setTimeout(send, 0);
    };
    w.WardingBridge = {
      postMessage(raw: string) {
        const m = JSON.parse(raw);
        push(m);
        if (m.stage !== 'c') return;
        if (c.failMethods.includes(m.method)) return respond(m.id, false, `${m.method} 실패(e2e)`);
        const prefs = { ...c.prefs, ...read(PREFS, {}) };
        switch (m.method) {
          case 'getPref':
            return respond(m.id, true, prefs[m.key] ?? '');
          case 'setPref':
            prefs[m.key] = m.value;
            sessionStorage.setItem(PREFS, JSON.stringify(prefs));
            return respond(m.id, true, null);
          case 'getNotificationPermission':
            return respond(m.id, true, c.notificationPermission);
          case 'requestNotificationPermission':
            return respond(m.id, true, c.requestPermissionResult);
          default:
            return respond(m.id, true, null);
        }
      },
    };
    if (!c.skipEnv) {
      const sendEnv = (tries: number) => {
        if (typeof w.__wardingReceive === 'function') {
          w.__wardingReceive(
            JSON.stringify({
              type: 'env',
              env: {
                signedIn: c.signedIn,
                reduceMotion: false,
                safeAreaTop: 0,
                safeAreaBottom: 0,
                hasBottomNav: c.hasBottomNav,
                supports: c.supports,
                appVersion: 'e2e',
              },
            }),
          );
        } else if (tries < 250) setTimeout(() => sendEnv(tries + 1), 20);
      };
      sendEnv(0);
    }
  }, cfg);
}

/** 지금까지 웹이 네이티브로 보낸 메시지(페이지 이동을 넘어 누적). */
export async function bridgeMessages(page: Page): Promise<BridgeMessage[]> {
  return page.evaluate(() => {
    try {
      return JSON.parse(sessionStorage.getItem('__e2eBridgeLog') ?? '[]');
    } catch {
      return [];
    }
  });
}

/** 특정 메시지만. `type`(Stage A) 또는 `method`(Stage C) 로 거른다. */
export async function bridgeCalls(page: Page, name: string): Promise<BridgeMessage[]> {
  return (await bridgeMessages(page)).filter((m) => m.type === name || m.method === name);
}
