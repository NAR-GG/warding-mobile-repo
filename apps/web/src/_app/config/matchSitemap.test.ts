import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';

import { FIRST_MATCH_DATE, MAX_PAGES_PER_LEAGUE, type FetchMatchPage, type MatchPageResult, collectMatches } from './matchSitemap';

const page = (ids: [string, string | null][], next: string | null = null): MatchPageResult => ({
  ok: true,
  value: { matches: ids.map(([matchId, date]) => ({ matchId, date })), nextCursor: next, hasNext: next !== null },
});

describe('collectMatches', () => {
  // 운영 서버 동작: 허용 목록 밖 리그명으로 저장된 경기가 섞인 페이지는 통째로 400 이다.
  it('허용 밖 리그 경기가 DB 에 있어도 거절되는 요청 없이 허용 리그 경기를 전부 모은다', async () => {
    const allowed = ['LCK', 'WORLDS'];
    const db = [
      { id: '1', date: '2024-09-06', league: 'LCK' },
      { id: 'bad1', date: '2024-09-08', league: 'UNKNOWN_CUP' },
      { id: '2', date: '2024-10-05', league: 'WORLDS' },
      { id: '3', date: '2026-01-14', league: 'LCK' },
      { id: 'bad2', date: '2026-01-18', league: 'UNKNOWN_CUP' },
      { id: '4', date: '2026-10-16', league: 'WORLDS' },
    ];
    let rejected = 0;
    const server: FetchMatchPage = async ({ league, from, cursor }) => {
      const rows = db.filter((m) => (league === 'ALL' || m.league === league) && m.date >= from);
      const start = Number(cursor ?? 0);
      const slice = rows.slice(start, start + 1);
      if (slice.some((m) => !allowed.includes(m.league))) {
        rejected += 1;
        return { ok: false };
      }
      return page(slice.map((m) => [m.id, m.date]), start + 1 < rows.length ? String(start + 1) : null);
    };
    const out = await collectMatches(server, allowed);
    assert.deepEqual(out.map((m) => m.id).sort(), ['1', '2', '3', '4']);
    assert.equal(rejected, 0);
  });

  it('같은 시작일로 커서를 이어 받고, 날짜 없는 경기와 중복은 뺀다', async () => {
    const calls: unknown[] = [];
    const out = await collectMatches(async (q) => {
      calls.push(q);
      return q.cursor ? page([['1', '2024-01-02'], ['2', '2024-01-03']]) : page([['1', '2024-01-02'], ['x', null]], 'c1');
    }, ['LCK']);
    assert.deepEqual(out.map((m) => m.id), ['1', '2']);
    assert.deepEqual(calls, [
      { league: 'LCK', from: FIRST_MATCH_DATE, cursor: null },
      { league: 'LCK', from: FIRST_MATCH_DATE, cursor: 'c1' },
    ]);
  });

  it('한 리그가 실패하면 로그를 남기고, 받은 것과 다른 리그는 살린다', async () => {
    const error = mock.method(console, 'error', () => {});
    const out = await collectMatches(async ({ league, cursor }) => {
      if (league === 'LPL') return page([['b', '2024-01-03']]);
      return cursor ? { ok: false } : page([['a', '2024-01-02']], 'c1');
    }, ['LCK', 'LPL']);
    assert.deepEqual(out.map((m) => m.id), ['a', 'b']);
    assert.equal(error.mock.callCount(), 1);
    assert.match(String(error.mock.calls[0]?.arguments[0]), /LCK/);
    error.mock.restore();
  });

  it('커서가 끝나지 않으면 상한에서 멈추고 로그를 남긴다', async () => {
    const error = mock.method(console, 'error', () => {});
    let n = 0;
    await collectMatches(async () => page([[String((n += 1)), '2024-01-02']], 'same'), ['LCK']);
    assert.equal(n, MAX_PAGES_PER_LEAGUE);
    assert.equal(error.mock.callCount(), 1);
    assert.match(String(error.mock.calls[0]?.arguments[0]), /상한/);
    error.mock.restore();
  });
});
