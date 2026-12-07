import 'server-only';

// 일정 목록 조회 — 서버 렌더(첫 화면)와 서버 액션(이어 받기)이 같이 쓴다.
// Dart `MatchListViewModel` 의 `_fetchEntryPage`·`_extendBottom`·`_extendTop` 를 옮겼다.

import type { MatchPage, ScheduleMatch } from 'warding-api';
import { fetchMatches } from 'warding-api/server';

import type { ScheduleFilter } from '../lib/filter';
import { MAX_PREFETCH, MIN_PER_LOAD, PAGE_SIZE, applyClientFilters } from '../lib/list';

export type ListParams = {
  filter: ScheduleFilter;
  /** 목록을 시작하는 날짜(`YYYY-MM-DD`). */
  anchor: string;
  today: string;
  /** 선택한 리그의 이름(안전망 필터용). 전체면 null. */
  leagueName: string | null;
  /** 기기 UTC 오프셋(분) — 일정 API 가 이 시간대로 날짜를 묶는다. 생략하면 KST. */
  utcOffset?: number;
};

/** 과거→미래 오름차순 경기 + 양쪽 끝 커서. */
export type ListChunk = {
  matches: ScheduleMatch[];
  nextCursor: string | null;
  hasFuture: boolean;
  prevCursor: string | null;
  hasPast: boolean;
};

export type ChunkResult = { ok: true; chunk: ListChunk } | { ok: false };

export type Direction = 'future' | 'past';

// 진행 중 경기 점수가 바뀌는 화면이라 캐시하지 않는다(네이티브도 목록은 캐시를 안 쓴다).
const NO_STORE = { cache: 'no-store' } as const;

const tail = (page: MatchPage) => ({
  nextCursor: page.nextCursor,
  hasFuture: page.hasNext && page.nextCursor !== null,
  prevCursor: page.prevCursor,
  hasPast: page.hasPrev && page.prevCursor !== null,
});

const base = (p: ListParams) => ({
  league: p.filter.league,
  size: PAGE_SIZE,
  seasonYear: p.filter.season,
  ...(p.utcOffset === undefined ? {} : { utcOffset: p.utcOffset }),
});

/** 첫 페이지. '오늘 이후' 는 `from`, 그 외는 `around` 로 과거 절반+미래 절반을 한 번에 받는다. */
async function fetchEntry(p: ListParams): Promise<ChunkResult> {
  const r = await fetchMatches(
    p.filter.sort === 2 ? { ...base(p), from: p.anchor } : { ...base(p), around: p.anchor },
    NO_STORE,
  );
  if (!r.ok) return { ok: false };
  const t = tail(r.value);
  return {
    ok: true,
    chunk: {
      matches: applyClientFilters(r.value.matches, p.filter, p),
      ...t,
      // '오늘 이후' 는 과거를 보여 줄 일이 없다.
      hasPast: p.filter.sort !== 2 && t.hasPast,
    },
  };
}

/**
 * [dir] 방향으로 페이지를 이어 받는다. 클라이언트 팀 필터를 거친 결과가 [MIN_PER_LOAD] 미만이면
 * 최대 [MAX_PREFETCH] 번까지 더 받는다. 도중에 실패하면 지금까지 모은 것을 돌려준다
 * (이어 받기 실패는 목록 사용을 막지 않는다 — 다음 스크롤에 다시 받는다).
 *
 * 돌려주는 `matches` 는 **새로 받은 것만**이고 커서는 이어 받은 뒤의 값이다.
 */
export async function extendChunk(
  p: ListParams,
  start: { dir: Direction; nextCursor: string | null; prevCursor: string | null },
): Promise<ChunkResult> {
  let nextCursor = start.nextCursor;
  let prevCursor = start.prevCursor;
  let hasFuture = start.dir === 'future' ? nextCursor !== null : false;
  let hasPast = start.dir === 'past' ? prevCursor !== null : false;
  let acc: ScheduleMatch[] = [];
  let attempts = 0;
  let failed = false;

  while ((start.dir === 'future' ? hasFuture : hasPast) && acc.length < MIN_PER_LOAD && attempts < MAX_PREFETCH) {
    const r =
      start.dir === 'future'
        ? await fetchMatches({ ...base(p), cursor: nextCursor, from: p.anchor }, NO_STORE)
        : await fetchMatches({ ...base(p), before: prevCursor }, NO_STORE);
    attempts += 1;
    if (!r.ok) {
      failed = true;
      break;
    }
    const got = applyClientFilters(r.value.matches, p.filter, p);
    if (start.dir === 'future') {
      acc = [...acc, ...got];
      nextCursor = r.value.nextCursor;
      hasFuture = r.value.hasNext && r.value.nextCursor !== null;
    } else {
      acc = [...got, ...acc];
      prevCursor = r.value.prevCursor;
      hasPast = r.value.hasPrev && r.value.prevCursor !== null;
    }
  }
  // 첫 시도부터 실패하면 호출부가 오류로 다룬다.
  if (failed && attempts === 1) return { ok: false };
  return { ok: true, chunk: { matches: acc, nextCursor, hasFuture, prevCursor, hasPast } };
}

/** 첫 화면: 진입 페이지 + (화면이 안 차면) 아래쪽 끝 방향 prefetch. */
export async function loadEntry(p: ListParams): Promise<ChunkResult> {
  const entry = await fetchEntry(p);
  if (!entry.ok || entry.chunk.matches.length >= MIN_PER_LOAD) return entry;
  // 화면 아래쪽 끝 = 최근순이면 과거, 아니면 미래.
  const dir: Direction = p.filter.sort === 0 ? 'past' : 'future';
  const c = entry.chunk;
  if (!(dir === 'past' ? c.hasPast : c.hasFuture)) return entry;
  const more = await extendChunk(p, { dir, nextCursor: c.nextCursor, prevCursor: c.prevCursor });
  if (!more.ok) return entry;
  return {
    ok: true,
    chunk: {
      matches: dir === 'future' ? [...c.matches, ...more.chunk.matches] : [...more.chunk.matches, ...c.matches],
      nextCursor: dir === 'future' ? more.chunk.nextCursor : c.nextCursor,
      hasFuture: dir === 'future' ? more.chunk.hasFuture : c.hasFuture,
      prevCursor: dir === 'past' ? more.chunk.prevCursor : c.prevCursor,
      hasPast: dir === 'past' ? more.chunk.hasPast : c.hasPast,
    },
  };
}
