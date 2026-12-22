export const MATCH_PAGE_SIZE = 26;
export const FIRST_MATCH_YEAR = 2023;
const MAX_PAGES_PER_YEAR = 80;

export type SitemapMatch = { matchId: string; date: string | null };

export type MatchPageResult =
  | { ok: true; value: { matches: SitemapMatch[]; nextCursor: string | null; hasNext: boolean } }
  | { ok: false };

export type FetchMatchPage = (query: { from: string; cursor: string | null }) => Promise<MatchPageResult>;

export type DatedMatch = { id: string; date: string };

const nextDay = (date: string): string => new Date(Date.parse(date) + 86_400_000).toISOString().slice(0, 10);

export async function collectYear(fetchPage: FetchMatchPage, year: number): Promise<DatedMatch[]> {
  const end = `${year + 1}-01-01`;
  const out: DatedMatch[] = [];
  let from = `${year}-01-01`;
  let cursor: string | null = null;
  for (let i = 0; i < MAX_PAGES_PER_YEAR; i += 1) {
    const page = await fetchPage({ from, cursor });
    if (!page.ok) {
      const last = out.at(-1);
      if (!last) break;
      const resume = nextDay(last.date);
      if (resume <= from) break;
      from = resume;
      cursor = null;
      continue;
    }
    for (const m of page.value.matches) {
      if (!m.date) continue;
      if (m.date >= end) return out;
      out.push({ id: m.matchId, date: m.date });
    }
    if (!page.value.hasNext || !page.value.nextCursor) break;
    cursor = page.value.nextCursor;
  }
  return out;
}

export async function collectMatches(fetchPage: FetchMatchPage, lastYear: number): Promise<DatedMatch[]> {
  const years = Array.from({ length: lastYear - FIRST_MATCH_YEAR + 1 }, (_, i) => FIRST_MATCH_YEAR + i);
  const perYear = await Promise.all(years.map((y) => collectYear(fetchPage, y)));
  const unique = new Map<string, DatedMatch>();
  for (const m of perYear.flat()) unique.set(m.id, m);
  return [...unique.values()];
}
