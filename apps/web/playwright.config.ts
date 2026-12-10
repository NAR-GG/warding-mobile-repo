import { defineConfig, devices } from '@playwright/test';

import { acquireSingleRun } from './e2e/support/single-run';

// 같은 포트를 쓰는 e2e 가 둘 이상 도는 것을 막는다(이유는 single-run.ts).
acquireSingleRun();

/**
 * 웹앱 e2e 설정 — 근거와 구조는 `e2e/README.md`.
 *
 * 포트는 e2e 전용이다(웹 4300 · 목 API 4200). 개발용 3100 과 겹치지 않아 `web:dev` 가 떠 있어도 돈다.
 * 웹 서버는 **프로덕션 빌드**(`NEXT_DIST_DIR=.next-e2e`)를 띄운다 — dev 서버와 폴더를 나눠야 캐시가
 * 깨지지 않고(next.config.mjs 주석), 실제 번들로 검증하는 편이 웹뷰가 받는 것과 같다.
 */
export const WEB_PORT = 4300;
export const API_PORT = 4200;

export default defineConfig({
  testDir: './e2e/specs',
  outputDir: './e2e/.results',
  // 목 서버가 상태(좋아요 토글·쓰기 로그)를 하나 가진다 — 직렬로 돌리고 상태는 테스트 시작에 리셋한다.
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never', outputFolder: 'e2e/.report' }]] : [['list']],
  use: {
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      // 안드로이드 웹뷰(크로미움) 근사 + 설계 기준 402×874.
      name: 'chromium-mobile',
      use: {
        ...devices['Pixel 7'],
        viewport: { width: 402, height: 874 },
        userAgent:
          'Mozilla/5.0 (Linux; Android 14; Pixel 7 Build/UP1A.231105.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/124.0.0.0 Mobile Safari/537.36',
      },
    },
    {
      // iOS 는 WKWebView 라 WebKit 이 가장 가깝다.
      name: 'webkit-iphone',
      use: {
        ...devices['iPhone 14 Pro'],
        viewport: { width: 402, height: 874 },
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
      },
    },
  ],
  webServer: [
    {
      command: 'node e2e/mock-api/server.mjs',
      url: `http://127.0.0.1:${API_PORT}/__e2e/health`,
      env: { E2E_API_PORT: String(API_PORT), E2E_MODE: process.env.E2E_MODE ?? 'replay' },
      reuseExistingServer: !process.env.CI,
      timeout: 15_000,
    },
    {
      // Next 데이터 캐시(`revalidate`)가 디스크에 남아 이전 실행의 응답을 돌려주면 목이 호출되지 않는다 — 매번 비운다.
      command: `rm -rf .next-e2e/cache/fetch-cache && npx next start -p ${WEB_PORT}`,
      url: `http://127.0.0.1:${WEB_PORT}/notice`,
      env: {
        NEXT_DIST_DIR: '.next-e2e',
        WARDING_API_HOST: `http://127.0.0.1:${API_PORT}`,
      },
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
});
