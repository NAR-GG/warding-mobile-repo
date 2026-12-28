import { DEFAULT_LOCALE, LANG_COOKIE, type Locale } from 'warding-i18n';

export type SuggestedLocale = Exclude<Locale, 'ko'>;

const SUGGESTABLE: readonly SuggestedLocale[] = ['en', 'vi'];

export const SUGGESTION_TEXT: Record<SuggestedLocale, { prompt: string; accept: string; dismiss: string }> = {
  en: { prompt: 'View this page in English?', accept: 'English', dismiss: 'Close' },
  vi: { prompt: 'Xem trang này bằng tiếng Việt?', accept: 'Tiếng Việt', dismiss: 'Đóng' },
};

const hasLangCookie = (cookie: string): boolean =>
  cookie.split(';').some((part) => part.trim().startsWith(`${LANG_COOKIE}=`));

export function suggestedLocale(languages: readonly string[], cookie: string, currentLang: string): SuggestedLocale | null {
  if (currentLang !== DEFAULT_LOCALE || hasLangCookie(cookie)) return null;
  for (const tag of languages) {
    const primary = tag.toLowerCase().split('-')[0];
    if (primary === DEFAULT_LOCALE) return null;
    const match = SUGGESTABLE.find((l) => l === primary);
    if (match !== undefined) return match;
  }
  return null;
}

export const langCookie = (lang: Locale): string => `${LANG_COOKIE}=${lang}; path=/; max-age=31536000`;
