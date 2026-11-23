import { type Json, list, serverDate, str, strOr } from '../json';
import type { NewsArticle } from './types';

/**
 * 서버가 네이버 기사 제목을 **HTML 엔티티째** 줄 수 있다(`&#39;`·`&quot;` 등, 본문
 * `subContent` 에서 실측 2026-11-24). 네이티브 `Text` 는 받은 그대로 보여 주므로
 * 제목에 엔티티가 오면 네이티브도 그대로 보인다 — 웹은 풀어서 보여 주는 쪽이 낫다고
 * 보고 푼다(태그는 오지 않아 엔티티만).
 */
export function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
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
