import { API_BASE_URL, getJson, type RequestOptions, type Result } from '../client';
import { toShortsPage } from './mappers';
import type { ShortsPage } from './types';

/**
 * 쇼츠 목록. `GET /api/story/videos` — **인증이 필요 없다**(실측 2026-11-24).
 *
 * `sort` 는 `latest`(기본)·`views`·`likes`. 그 밖의 값은 서버가 에러 없이 latest 로
 * 처리한다. `teamCode` 가 있으면 그 팀 채널만이다.
 */
export function fetchShortsPage(
  {
    sort = 'latest',
    size = 20,
    page = 0,
    teamCode,
  }: { sort?: string; size?: number; page?: number; teamCode?: string } = {},
  options: RequestOptions = {},
): Promise<Result<ShortsPage>> {
  const q = new URLSearchParams({ sort, size: String(size), page: String(page) });
  if (teamCode !== undefined && teamCode !== '') q.set('teamCode', teamCode);
  return getJson(`${API_BASE_URL}/story/videos?${q}`, toShortsPage, options);
}
