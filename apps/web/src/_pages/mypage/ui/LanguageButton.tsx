'use client';

import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';

import { isInWebView, setPref } from '@/shared/bridge';
import { stripLocalePrefix } from '@/shared/lib';
import { LANG_COOKIE, LOCALES, parseLocale, type Locale } from 'warding-i18n';
import { Sheet } from 'warding-ui';

const LABEL_KEYS = { ko: 'languageKo', en: 'languageEn', vi: 'languageVi' } as const;

/**
 * 헤더 지구본 + 언어 시트 — Dart `showLanguageSettingSheet` 와 같은 모양이다.
 *
 * **언어의 원본은 네이티브 `AppLanguage` 다.** 웹이 따로 저장하지 않고 기기 설정
 * 브리지(`setPref('appLanguage')`)로 네이티브에 쓴다 — 하단 네비·네이티브 화면이
 * 같이 바뀌고, 네이티브가 `warding_lang` 쿠키를 다시 심은 **뒤에** 응답이 오므로
 * 그 다음 `router.refresh()` 가 새 언어로 서버 렌더를 받는다.
 *
 * 브라우저(웹뷰 밖, 개발용)에서는 브리지가 없어 쿠키를 직접 쓴다.
 */
export function LanguageButton() {
  const t = useTranslations('mypage');
  const locale = parseLocale(useLocale());
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  async function pick(next: Locale) {
    setOpen(false);
    if (next === locale) return;
    try {
      if (isInWebView()) {
        await setPref('appLanguage', next);
      } else {
        document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000`;
      }
      const unprefixed = stripLocalePrefix(pathname);
      if (unprefixed === pathname) router.refresh();
      else router.replace(unprefixed);
    } catch {
      // 저장하지 못하면 언어가 그대로라 사용자가 바로 알아본다. 맞는 문구가 arb 에
      // 없어 따로 안내하지 않는다.
    }
  }

  return (
    <>
      <button
        type="button"
        className="mpg-globe"
        aria-label={t('languageSetting')}
        onClick={() => setOpen(true)}
      >
        <svg
          viewBox="0 0 24 24"
          width="24"
          height="24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
          <path d="M2 12h20" />
        </svg>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} label={t('languageSetting')}>
        <h2 className="mpg-lang__title">{t('languageSetting')}</h2>
        {LOCALES.map((l) => (
          <button
            key={l}
            type="button"
            className={l === locale ? 'mpg-lang__opt mpg-lang__opt--on' : 'mpg-lang__opt'}
            onClick={() => void pick(l)}
          >
            {t(LABEL_KEYS[l])}
          </button>
        ))}
      </Sheet>
    </>
  );
}
