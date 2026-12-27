export const MATCH_PAGE_SIZE = 50;
export const FIRST_MATCH_DATE = '2023-01-01';
// 서버가 같은 커서를 계속 돌려줄 때 무한히 돌지 않게 하는 안전장치(리그당 4,000경기).
export const MAX_PAGES_PER_LEAGUE = 80;

export type SitemapMatch = { matchId: string; date: string | null };

export type MatchPageResult =
  | { ok: true; value: { matches: SitemapMatch[]; nextCursor: string | null; hasNext: boolean } }
  | { ok: false };

export type FetchMatchPage = (query: {
  league: string;
  from: string;
  cursor: string | null;
}) => Promise<MatchPageResult>;

export type DatedMatch = { id: string; date: string };

async function collectLeague(fetchPage: FetchMatchPage, league: string): Promise<DatedMatch[]> {
  const out: DatedMatch[] = [];
  let cursor: string | null = null;
  for (let i = 0; i < MAX_PAGES_PER_LEAGUE; i += 1) {
    const page = await fetchPage({ league, from: FIRST_MATCH_DATE, cursor });
    if (!page.ok) {
      console.error(`[sitemap] ${league} 경기 목록 조회 실패(${i + 1}번째 페이지) — 이후 경기가 사이트맵에서 빠진다`);
      return out;
    }
    for (const m of page.value.matches) if (m.date) out.push({ id: m.matchId, date: m.date });
    if (!page.value.hasNext || !page.value.nextCursor) return out;
    cursor = page.value.nextCursor;
  }
  console.error(`[sitemap] ${league} 경기가 상한 ${MAX_PAGES_PER_LEAGUE}페이지를 넘었다 — 이후 경기가 사이트맵에서 빠진다`);
  return out;
}

/**
 * 리그별로 커서를 끝까지 따라가 경기를 모은다.
 *
 * `league=ALL` 로 받으면 안 된다 — DB 에 허용 목록 밖 리그명으로 저장된 경기가 페이지에 하나라도
 * 섞이면 서버가 그 페이지 전체를 400 으로 거절한다(2026-12-27 실측, 2026년 경기가 통째로 빠졌다).
 */
export async function collectMatches(fetchPage: FetchMatchPage, leagues: readonly string[]): Promise<DatedMatch[]> {
  const perLeague = await Promise.all(leagues.map((l) => collectLeague(fetchPage, l)));
  const unique = new Map<string, DatedMatch>();
  for (const m of perLeague.flat()) unique.set(m.id, m);
  return [...unique.values()];
}
