import '../styles/globals.css';

import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { UiLabelsProvider } from 'warding-ui';

import { BridgeProvider } from './BridgeProvider';

/**
 * 루트 레이아웃 본체. `app/layout.tsx` 가 이것을 re-export 한다.
 *
 * 전역 CSS import 가 여기 있는 이유: 토큰 → 컴포넌트 스타일 → 리셋 순서가
 * 한 파일(`globals.css`)에 고정돼 있고, 그 파일이 `_app` 레이어에 속한다.
 *
 * 언어는 쿠키 `warding_lang` 에서 읽는다(`shared/i18n/request.ts`). 번역된
 * 화면의 클라이언트 컴포넌트가 `useTranslations` 를 쓰도록 공급자를 둔다.
 */
export async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const common = await getTranslations('common');
  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider>
          {/* `packages/ui` 는 번역 라이브러리를 모른다 — 공용 컴포넌트의 기본 문구를 여기서 내려 준다. */}
          <UiLabelsProvider labels={{ cancel: common('cancel'), confirm: common('confirm') }}>
            <BridgeProvider>{children}</BridgeProvider>
          </UiLabelsProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
