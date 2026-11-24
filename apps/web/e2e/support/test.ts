import { test as base, expect, type Page } from '@playwright/test';

import { bridgeCalls, bridgeMessages, installBridge, type BridgeOptions } from './bridge';

const WEB = 'http://127.0.0.1:4300';
export const MOCK = 'http://127.0.0.1:4200';
/** 목 서버가 로그인으로 인정하는 토큰. */
export const GOOD_TOKEN = 'e2e-token';

type Options = {
  /** 로그인 쿠키. 'good' 로그인, 'expired' 만료·위조 토큰(401), 'none' 비로그인. */
  auth: 'good' | 'expired' | 'none';
  lang: 'ko' | 'en';
  bridgeOptions: BridgeOptions;
};

/** 1×1 PNG — 외부 이미지(cloudinary·ddragon·lolesports·youtube)를 오프라인으로 대신한다. */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

export type WriteRecord = { method: string; path: string; query: Record<string, string>; body: any; auth: boolean };

export type Api = {
  /** 쓰기 요청 기록(GET 제외). */
  requests(): Promise<WriteRecord[]>;
  /** 이 서버가 뜬 뒤 비어 있던 GET 엔드포인트. */
  misses(): Promise<string[]>;
};

export type Bridge = {
  messages(): ReturnType<typeof bridgeMessages>;
  calls(name: string): ReturnType<typeof bridgeCalls>;
};

export const test = base.extend<Options & { api: Api; bridge: Bridge }>({
  auth: ['good', { option: true }],
  lang: ['ko', { option: true }],
  bridgeOptions: [{}, { option: true }],

  page: async ({ page, context, auth, lang, bridgeOptions }, use) => {
    await fetch(`${MOCK}/__e2e/reset`);
    const cookies: { name: string; value: string; url: string }[] = [{ name: 'warding_lang', value: lang, url: WEB }];
    if (auth !== 'none') {
      cookies.push({ name: 'warding_jwt', value: auth === 'good' ? GOOD_TOKEN : 'expired-token', url: WEB });
    }
    await context.addCookies(cookies);
    await installBridge(page, { signedIn: auth !== 'none', ...bridgeOptions });
    // 외부(웹·목 API 가 아닌) 요청은 네트워크에 나가지 않는다 — 이미지는 1×1 PNG 로, 나머지는 막는다.
    await page.route(
      (u) => u.hostname !== '127.0.0.1' && u.protocol.startsWith('http'),
      (r) =>
        r.request().resourceType() === 'image'
          ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG })
          : r.abort(),
    );
    await use(page);
  },

  api: async ({}, use) => {
    await use({
      requests: async () => (await fetch(`${MOCK}/__e2e/requests`)).json(),
      misses: async () => (await fetch(`${MOCK}/__e2e/misses`)).json(),
    });
  },

  bridge: async ({ page }, use) => {
    await use({ messages: () => bridgeMessages(page), calls: (n) => bridgeCalls(page, n) });
  },
});

/** 깨진 이미지(로드가 끝났는데 naturalWidth 0)의 src 목록. */
export async function brokenImages(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.src !== '').map((i) => i.src),
  );
}

/** 이미지 로드가 끝난 뒤 깨진 것이 0 인지 단언한다. */
export async function expectNoBrokenImages(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle');
  await expect.poll(() => brokenImages(page), { timeout: 5_000 }).toEqual([]);
}

export { expect };
