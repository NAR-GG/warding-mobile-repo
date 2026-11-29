import type { Tx } from '@/shared/i18n';

/** 위키 이력의 "N분 전" — 공용 `timeAgo` 네임스페이스 번역 함수를 받는다. */
export function agoLabel(minutes: number, t: Tx): string {
  if (minutes < 1) return t('justNow');
  if (minutes < 60) return t('minutes', { n: minutes });
  if (minutes < 60 * 24) return t('hours', { n: Math.floor(minutes / 60) });
  return t('days', { n: Math.floor(minutes / (60 * 24)) });
}

/** 커리어 줄 "2025 – T1" 을 기간·소속으로 가른다. 못 가르면 null(통째로 그린다). */
export function splitCareer(text: string): { period: string; name: string } | null {
  const m = /^([\d\s–-]+?)\s(\D.*)$/.exec(text);
  return m === null ? null : { period: (m[1] as string).trim(), name: m[2] as string };
}
