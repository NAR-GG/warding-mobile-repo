import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isAppWebView, shouldRedirectToRoot } from './appWebView';

const ANDROID_WEBVIEW =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7 Build/UP1A.231105.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/124.0.0.0 Mobile Safari/537.36';
const ANDROID_CHROME =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';
const IOS_WEBVIEW = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
const IOS_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const DESKTOP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

describe('isAppWebView', () => {
  it('안드로이드·iOS 웹뷰와 앱 쿠키는 앱이다', () => {
    assert.equal(isAppWebView(ANDROID_WEBVIEW, false), true);
    assert.equal(isAppWebView(IOS_WEBVIEW, false), true);
    assert.equal(isAppWebView(DESKTOP, true), true);
  });

  it('일반 브라우저는 앱이 아니다', () => {
    assert.equal(isAppWebView(ANDROID_CHROME, false), false);
    assert.equal(isAppWebView(IOS_SAFARI, false), false);
    assert.equal(isAppWebView(DESKTOP, false), false);
    assert.equal(isAppWebView(null, false), false);
  });
});

describe('shouldRedirectToRoot', () => {
  it('브라우저는 공개 경로 밖에서 / 로 보낸다', () => {
    assert.equal(shouldRedirectToRoot('/home', DESKTOP, false), true);
    assert.equal(shouldRedirectToRoot('/community/post/1', IOS_SAFARI, false), true);
  });

  it('공개 경로·정적 파일·API 는 그대로 둔다', () => {
    for (const p of ['/', '/ads', '/api/health', '/_next/static/a.js', '/landing/hero.jpg', '/icon.png', '/robots.txt', '/opengraph-image']) {
      assert.equal(shouldRedirectToRoot(p, DESKTOP, false), false, p);
    }
  });

  it('앱은 어디든 그대로 둔다', () => {
    assert.equal(shouldRedirectToRoot('/home', ANDROID_WEBVIEW, false), false);
    assert.equal(shouldRedirectToRoot('/home', DESKTOP, true), false);
  });
});
