import { createTranslator } from 'next-intl';

import en from '../build/web.en.json';
import ko from '../build/web.ko.json';
import vi from '../build/web.vi.json';
import type { Locale } from './locale';
import type { Tx } from './tx';

/**
 * 테스트 전용 — 순수 함수(lib)에 넘길 번역 함수를 만든다. 실제 메시지 파일을 읽으므로
 * 키가 사라지거나 값이 바뀌면 테스트가 깨진다. 앱 번들에는 들어가지 않는다(테스트만 import).
 */
export function createTestTx(locale: Locale, namespace: string): Tx {
  return createTranslator({
    locale,
    messages: { ko, en, vi }[locale],
    namespace,
  } as Parameters<typeof createTranslator>[0]) as unknown as Tx;
}
