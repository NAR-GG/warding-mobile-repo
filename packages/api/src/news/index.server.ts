import { API_BASE_URL, getJson, type RequestOptions, type Result } from '../client';
import { toNewsArticles } from './mappers';
import type { NewsArticle } from './types';

/** 홈 뉴스. `GET /api/home/news` — 비회원 조회가 열려 있다(실측 2026-11-24). */
export function fetchHomeNews(options: RequestOptions = {}): Promise<Result<NewsArticle[]>> {
  return getJson(`${API_BASE_URL}/home/news`, toNewsArticles, options);
}
