import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { type FetchMatchPage, type MatchPageResult, collectMatches, collectYear } from './matchSitemap';

const page = (ids: [string, string][], next: string | null): MatchPageResult => ({
  ok: true,
  value: { matches: ids.map(([matchId, date]) => ({ matchId, date })), nextCursor: next, hasNext: next !== null },
});

describe('collectYear', () => {
  it('커서를 따라 끝까지 받고 다음 해 경기에서 멈춘다', async () => {
    const calls: unknown[] = [];
    const fetchPage: FetchMatchPage = async (q) => {
      calls.push(q);
      if (!q.cursor) return page([['1', '2024-01-02']], 'c1');
      return page([['2', '2024-12-30'], ['3', '2025-01-01'], ['4', '2025-01-02']], 'c2');
    };
    const out = await collectYear(fetchPage, 2024);
    assert.deepEqual(out.map((m) => m.id), ['1', '2']);
    assert.equal(calls.length, 2);
  });

  it('커서가 거절되면 마지막 날 다음 날부터 이어 받는다', async () => {
    const calls: { from: string; cursor: string | null }[] = [];
    const fetchPage: FetchMatchPage = async (q) => {
      calls.push(q);
      if (q.cursor === 'bad') return { ok: false };
      if (q.from === '2024-01-01' && !q.cursor) return page([['1', '2024-01-02']], 'bad');
      return page([['2', '2024-01-03']], null);
    };
    const out = await collectYear(fetchPage, 2024);
    assert.deepEqual(out.map((m) => m.id), ['1', '2']);
    assert.deepEqual(calls.map((c) => c.from), ['2024-01-01', '2024-01-01', '2024-01-03']);
  });

  it('첫 페이지부터 실패하면 빈 결과로 끝난다', async () => {
    assert.deepEqual(await collectYear(async () => ({ ok: false }), 2024), []);
  });

  it('이어 받아도 계속 실패하면 무한히 돌지 않는다', async () => {
    let n = 0;
    const fetchPage: FetchMatchPage = async (q) => {
      n += 1;
      return q.from === '2024-01-01' && !q.cursor ? page([['1', '2024-01-02']], 'bad') : { ok: false };
    };
    const out = await collectYear(fetchPage, 2024);
    assert.deepEqual(out.map((m) => m.id), ['1']);
    assert.ok(n <= 4);
  });
});

describe('collectMatches', () => {
  it('연도별 결과를 합치고 중복 경기는 한 번만 담는다', async () => {
    const fetchPage: FetchMatchPage = async (q) =>
      q.from.startsWith('2023') ? page([['a', '2023-05-01'], ['dup', '2023-12-31']], null) : page([['dup', '2023-12-31'], ['b', '2024-02-01']], null);
    const out = await collectMatches(fetchPage, 2024);
    assert.deepEqual(out.map((m) => m.id).sort(), ['a', 'b', 'dup']);
  });
});
