/**
 * 웹이 지원하는 언어. **원본은 네이티브 `AppLanguage` 하나다** — 웹은 그 값을
 * 쿠키로 받아 읽기만 하고, 바꿀 때는 기기 설정 브리지(`appLanguage`)로 네이티브에
 * 쓴다. 웹에 따로 저장하면 앱의 하단 네비·네이티브 화면과 언어가 갈라진다.
 *
 * `LANG_COOKIE` 와 `appLanguage` 키는 Dart `kLangCookieName`·`web_prefs.dart` 와
 * 이름을 맞춘다(코드 생성이 없다).
 */
export const LOCALES = ['ko', 'en', 'vi'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'ko';

/** 네이티브가 JWT 쿠키와 같은 자리에서 심는 언어 쿠키. */
export const LANG_COOKIE = 'warding_lang';

export const LANG_HEADER = 'x-warding-lang';

/** 모르는 값·비어 있는 값은 기본 언어로 둔다 — 표시 언어일 뿐이라 폴백으로 충분하다. */
export function parseLocale(raw: string | null | undefined): Locale {
  return LOCALES.find((l) => l === raw) ?? DEFAULT_LOCALE;
}
