'use client';

import { useTranslations } from 'next-intl';

import type { Ago } from '../lib/rules';

/** `Ago`(단위·수) → 언어에 맞는 문구. 서버 컴포넌트는 `getTranslations` 로 같은 일을 한다. */
export function useAgo(): (a: Ago) => string {
  const t = useTranslations('home.ago');
  return (a) => t(a.unit, { n: a.n });
}
