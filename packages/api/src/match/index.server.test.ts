// 일정 API 4종이 `utcOffset` 을 검증해서 쿼리에 싣는지 — 실제 fetch 대신 URL 만 가로챈다.
// `--conditions=react-server` 필요(client.test.ts 참고).
import assert from 'node:assert/strict';
import test from 'node:test';

import { fetchMatches, fetchScheduleCalendar, fetchScheduleFilters, fetchSchedulesByDate, UTC_OFFSET_MINUTES } from './index.server';

async function urlsOf(run: () => Promise<unknown>): Promise<string[]> {
  const real = globalThis.fetch;
  const urls: string[] = [];
  globalThis.fetch = (async (u: unknown) => {
    urls.push(String(u));
    return new Response('{}', { status: 200 });
  }) as typeof fetch;
  try {
    await run();
  } finally {
    globalThis.fetch = real;
  }
  return urls;
}

const offsetOf = (url: string) => new URL(url).searchParams.get('utcOffset');

test('기본 상수는 KST 540 이다', () => {
  assert.equal(UTC_OFFSET_MINUTES, 540);
});

test('생략하면 KST(540) — 네 함수 모두', async () => {
  const urls = await urlsOf(async () => {
    await fetchScheduleCalendar({ month: '2026-12', leagues: ['ALL'] });
    await fetchSchedulesByDate({ date: '2026-12-07', leagues: ['ALL'] });
    await fetchMatches({ league: 'LCK' });
  });
  assert.equal(urls.length, 3);
  assert.deepEqual(urls.map(offsetOf), ['540', '540', '540']);
});

test('기기 오프셋을 그대로 싣는다(미국 서부 -480, 네팔 345, 최대 840)', async () => {
  for (const off of [-480, 345, 840, -720, 0]) {
    const urls = await urlsOf(async () => {
      await fetchScheduleCalendar({ month: '2026-12', leagues: ['ALL'], utcOffset: off });
      await fetchSchedulesByDate({ date: '2026-12-07', leagues: ['ALL'], utcOffset: off });
      await fetchMatches({ league: 'LCK', utcOffset: off });
    });
    assert.deepEqual(urls.map(offsetOf), [String(off), String(off), String(off)], String(off));
  }
});

test('이상한 값은 쿼리에 그대로 이어 붙이지 않고 540 으로 바꾼다', async () => {
  for (const bad of [9999, 1.5, NaN, -721]) {
    const urls = await urlsOf(() => fetchMatches({ league: 'LCK', utcOffset: bad }));
    assert.equal(offsetOf(urls[0] ?? ''), '540', String(bad));
    assert.equal((urls[0] ?? '').includes('NaN'), false);
  }
});

test('필터 조회에는 utcOffset 이 붙지 않는다(시간대 무관)', async () => {
  const urls = await urlsOf(() => fetchScheduleFilters('LCK'));
  assert.equal(offsetOf(urls[0] ?? ''), null);
});

const BASE = 'https://api.nar.kr/api/mobile';

async function urlOf(run: () => Promise<unknown>): Promise<string> {
  const urls = await urlsOf(run);
  assert.equal(urls.length, 1);
  return urls[0] ?? '';
}

test('URL 전체 모양 — 캘린더·하루치(반복 파라미터는 순서대로, 값은 인코딩)', async () => {
  assert.equal(
    await urlOf(() => fetchScheduleCalendar({ month: '2026-12', leagues: ['LCK', 'LEC'], teamIds: [1, 2], utcOffset: -480 })),
    `${BASE}/schedules/calendar?month=2026-12&league=LCK&league=LEC&teamId=1&teamId=2&utcOffset=-480`,
  );
  assert.equal(
    await urlOf(() => fetchSchedulesByDate({ date: '2026-12-07', leagues: ['A B'], teamIds: [3], utcOffset: 345 })),
    `${BASE}/schedules?date=2026-12-07&league=A%20B&teamId=3&utcOffset=345`,
  );
});

test('URL 전체 모양 — 경기 목록은 값이 있는 파라미터만 싣는다', async () => {
  assert.equal(
    await urlOf(() => fetchMatches({ league: 'LCK' })),
    `${BASE}/matches?league=LCK&size=20&utcOffset=540`,
  );
  assert.equal(
    await urlOf(() =>
      fetchMatches({
        league: 'L K',
        size: 50,
        cursor: 'c/1',
        teamId: 7,
        seasonYear: 2026,
        split: 'Spring 1',
        from: '2026-12-07',
        around: '2026-12-08',
        before: 'b=1',
        utcOffset: 840,
      }),
    ),
    `${BASE}/matches?league=L%20K&size=50&cursor=c%2F1&teamId=7&seasonYear=2026&split=Spring%201&from=2026-12-07&around=2026-12-08&before=b%3D1&utcOffset=840`,
  );
  // 0·null·빈 값은 싣지 않는다
  assert.equal(
    await urlOf(() => fetchMatches({ league: 'LCK', teamId: 0, seasonYear: null, cursor: '', split: null, from: null })),
    `${BASE}/matches?league=LCK&size=20&utcOffset=540`,
  );
});

test('필터 조회: 기본 리그는 LCK, 리그 코드는 인코딩', async () => {
  assert.equal(await urlOf(() => fetchScheduleFilters()), `${BASE}/schedules/filters?league=LCK`);
  assert.equal(await urlOf(() => fetchScheduleFilters('A&B')), `${BASE}/schedules/filters?league=A%26B`);
});

test('응답이 객체가 아니면 parse 실패(어느 응답인지 메시지에 남는다)', async () => {
  const real = globalThis.fetch;
  globalThis.fetch = (async () => new Response('[]', { status: 200 })) as typeof fetch;
  try {
    const cases: [string, () => Promise<{ ok: boolean; failure?: { kind: string; cause?: unknown } }>][] = [
      ['calendar', () => fetchScheduleCalendar({ month: '2026-12', leagues: [] }) as never],
      ['schedules', () => fetchSchedulesByDate({ date: '2026-12-07', leagues: [] }) as never],
      ['matches', () => fetchMatches({ league: 'LCK' }) as never],
      ['filters', () => fetchScheduleFilters() as never],
    ];
    for (const [name, run] of cases) {
      const r = await run();
      assert.equal(r.ok, false, name);
      assert.equal(r.failure?.kind, 'parse', name);
      assert.match(String((r.failure?.cause as Error).message), new RegExp(`^${name}: 객체가 아니다$`), name);
    }
  } finally {
    globalThis.fetch = real;
  }
});
