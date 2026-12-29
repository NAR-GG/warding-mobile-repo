import '../styles/globals.css';

import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { UiLabelsProvider } from 'warding-ui';

import { AppOnlyDialog } from '@/shared/app-only';
import { WebMonitoring } from '@/shared/monitoring';
import { UtcOffsetProvider } from '@/shared/lib';
import { readUtcOffset } from '@/shared/lib/index.server';

import { BridgeProvider } from './BridgeProvider';
import { BrowserNav } from './BrowserNav';
import { LanguageSuggestion } from './LanguageSuggestion';
import { NavBridge } from './NavBridge';
import { NavClearProvider } from './NavClearProvider';
import { PageViewTracker } from './PageViewTracker';

/** 첫 페인트 전에 `data-nav` 를 정한다(`NavClearProvider` 와 같은 규칙) — 바닥 고정 UI 가 한 번 튀지 않게. */
const NAV_BOOT = `(function(){try{var r=['/','/home','/schedule','/community','/subscription-feed','/my-player','/mypage'];var d=Number(sessionStorage.getItem('warding:webview:depth')||'0');document.documentElement.dataset.nav=(r.indexOf(location.pathname.replace(/^\\/(en|vi)(?=\\/|$)/,'')||'/')>=0||d>0)?'1':'0'}catch(e){document.documentElement.dataset.nav='1'}})();`;

/**
 * 루트 레이아웃 본체. `app/layout.tsx` 가 이것을 re-export 한다.
 *
 * 전역 CSS import 가 여기 있는 이유: 토큰 → 컴포넌트 스타일 → 리셋 순서가
 * 한 파일(`globals.css`)에 고정돼 있고, 그 파일이 `_app` 레이어에 속한다.
 *
 * 기기 시간대는 쿠키 `warding_utc_offset`(분)에서 읽는다(`shared/lib/time`). 언어는 쿠키 `warding_lang` 에서 읽는다(`packages/i18n/src/request.ts`). 번역된
 * 화면의 클라이언트 컴포넌트가 `useTranslations` 를 쓰도록 공급자를 둔다.
 */
export async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const common = await getTranslations('common');
  const report = await getTranslations('reportSheet');
  // 기기 시간대(쿠키 `warding_utc_offset`) — 클라이언트 컴포넌트가 SSR 과 같은 날짜 문자열을 내도록 내려 준다.
  const utcOffset = await readUtcOffset();
  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: NAV_BOOT }} />
      </head>
      <body>
        <NavClearProvider />
        <NavBridge />
        <WebMonitoring />
        <PageViewTracker />
        <LanguageSuggestion />
        <NextIntlClientProvider>
          {/* `packages/ui` 는 번역 라이브러리를 모른다 — 공용 컴포넌트의 기본 문구를 여기서 내려 준다. */}
          <UiLabelsProvider
            labels={{
              cancel: common('cancel'),
              confirm: common('confirm'),
              refreshDone: common('refreshDone'),
              reportSheet: {
                title: report('title'),
                abuse: report('abuse'),
                obscene: report('obscene'),
                ad: report('ad'),
                fraud: report('fraud'),
                spam: report('spam'),
                etc: report('etc'),
                etcHint: report('etcHint'),
                submit: report('submit'),
              },
            }}
          >
            <UtcOffsetProvider minutes={utcOffset}>
              <BridgeProvider>{children}</BridgeProvider>
              <BrowserNav />
              <AppOnlyDialog />
            </UtcOffsetProvider>
          </UiLabelsProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
