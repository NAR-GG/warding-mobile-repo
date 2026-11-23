/**
 * 번역 함수의 최소 모양 — `useTranslations`·`getTranslations`·`createTranslator` 가 돌려주는
 * 함수를 모두 받는다. 순수 함수(lib)가 next-intl 에 직접 묶이지 않게 하려는 타입이다.
 */
export type Tx = (key: string, values?: Record<string, string | number>) => string;
