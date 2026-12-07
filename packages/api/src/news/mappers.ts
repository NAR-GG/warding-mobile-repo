import { type Json, list, serverDate, str, strOr } from '../json';
import type { NewsArticle } from './types';

/**
 * 서버가 네이버 기사 제목을 **HTML 엔티티째** 줄 수 있다(`&#39;`·`&quot;` 등, 본문
 * `subContent` 에서 실측 2026-11-24). 네이티브 `Text` 는 받은 그대로 보여 주므로
 * 제목에 엔티티가 오면 네이티브도 그대로 보인다 — 웹은 풀어서 보여 주는 쪽이 낫다고
 * 보고 푼다(태그는 오지 않아 엔티티만).
 */
const NAMED: Record<string, string> = { quot: '"', apos: "'", lt: '<', gt: '>', amp: '&' };

/**
 * 한 번에 풀어서 **이중 해독을 막는다** — 순차 치환이면 `&#38;lt;` 가 `&lt;` 를 거쳐 `<` 까지
 * 풀린다. 코드 포인트가 범위를 넘는 숫자 엔티티(`&#99999999;`)는 `String.fromCodePoint` 가
 * RangeError 를 던져 기사 목록 전체가 parse 실패가 되므로 원문 그대로 둔다.
 */
export function decodeEntities(s: string): string {
  return s.replace(
    /&(?:#(\d+)|#[xX]([0-9a-fA-F]+)|(quot|apos|lt|gt|amp));/g,
    (whole, dec: string | undefined, hex: string | undefined, name: string | undefined) => {
      if (name !== undefined) return NAMED[name] ?? whole;
      const cp = dec !== undefined ? Number(dec) : parseInt(hex ?? '', 16);
      return Number.isSafeInteger(cp) && cp <= 0x10ffff ? String.fromCodePoint(cp) : whole;
    },
  );
}

export const toNewsArticle = (j: Json): NewsArticle => ({
  title: decodeEntities(strOr(j.title, '')),
  office: strOr(j.officeName, ''),
  createdAt: serverDate(j.createdAt),
  thumbnailUrl: str(j.thumbnail),
  postUrl: str(j.postUrl),
});

export function toNewsArticles(json: unknown): NewsArticle[] {
  if (!Array.isArray(json)) throw new TypeError('home/news: 배열이 아니다');
  return list(json, toNewsArticle);
}
