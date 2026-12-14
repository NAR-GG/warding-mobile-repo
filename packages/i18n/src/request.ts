import { cookies, headers } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';

import { LANG_COOKIE, LANG_HEADER, parseLocale } from './locale';

/**
 * next-intl 요청 설정 — URL 접두어(`/ko`·`/en`) 없는 방식이다.
 *
 * 웹뷰 경로가 `webview_routes.dart` 에 고정돼 있어 접두어를 붙이면 전부 깨진다.
 * 그래서 로케일을 **쿠키 `warding_lang`** 에서 읽는다(next-intl 공식 'without
 * i18n routing' 구성). 쿠키는 네이티브가 심는다 — 없으면 한국어다.
 *
 * 메시지는 번역한 화면의 네임스페이스만 들어 있다. **번역하지 않은 화면은 아직
 * 한국어 하드코딩이다**(마이페이지부터 옮기는 중).
 */
export default getRequestConfig(async () => {
  const fromPath = (await headers()).get(LANG_HEADER);
  const locale = parseLocale(fromPath ?? (await cookies()).get(LANG_COOKIE)?.value);
  const messages = (await import(`../build/web.${locale}.json`)).default;
  return { locale, messages };
});
