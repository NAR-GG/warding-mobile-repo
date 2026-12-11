// 일정 목록(무한 스크롤)의 순수 로직 — Dart `MatchListViewModel` 의 그룹·머지·클라이언트 필터를
// 옮겼다. 서버 응답은 **항상 과거→미래** 오름차순이라 상태는 늘 오름차순으로 들고, 화면 방향
// (최근순)은 그릴 때만 뒤집는다 — 네이티브처럼 담을 때 뒤집으면 위·아래 끝이 정렬마다 바뀐다.

import type { ScheduleMatch } from 'warding-api';

import { ALL_LEAGUES, type ScheduleFilter } from './filter';
import { monthOf } from './calendar';

export type DayGroup = { date: string | null; matches: ScheduleMatch[] };

/** 한 번에 받는 경기 수. 서버 상한이 50 이다. */
export const PAGE_SIZE = 50;
/** 필터를 거친 결과가 이보다 적으면 다음 페이지를 이어 받는다(화면이 안 차면 스크롤이 안 걸린다). */
export const MIN_PER_LOAD = 5;
export const MAX_PREFETCH = 5;

/** 받은 순서를 지키며 같은 날짜끼리 묶는다. */
export function groupByDate(matches: readonly ScheduleMatch[]): DayGroup[] {
  const out: DayGroup[] = [];
  for (const m of matches) {
    const last = out[out.length - 1];
    if (last !== undefined && last.date === m.date) last.matches.push(m);
    else out.push({ date: m.date, matches: [m] });
  }
  return out;
}

/**
 * 오늘 경기가 없어도 받은 범위 안이면 오늘 자리에 빈 그룹을 끼운다(목업 v3 — 경기 없는 날은 건너뛰고 오늘만
 * "경기 없음" 으로 남긴다). 받은 범위 밖이면 끼우지 않는다(그 너머를 아직 모른다). 화면 방향(`sort`)을 따른다.
 */
export function withToday(oriented: readonly DayGroup[], today: string, sort: ScheduleFilter['sort']): DayGroup[] {
  const dates = oriented.flatMap((g) => (g.date === null ? [] : [g.date]));
  if (dates.length === 0 || dates.includes(today)) return [...oriented];
  const first = dates.reduce((a, b) => (a < b ? a : b));
  const last = dates.reduce((a, b) => (a > b ? a : b));
  if (today < first || today > last) return [...oriented];
  const desc = sort === 0;
  const at = oriented.findIndex((g) => g.date !== null && (desc ? g.date < today : g.date > today));
  const out = [...oriented];
  out.splice(at < 0 ? out.length : at, 0, { date: today, matches: [] });
  return out;
}

/** 뒤(미래 쪽)에 이어 붙인다. 경계 날짜가 겹치면 한 그룹으로 합친다. */
export function appendGroups(base: readonly DayGroup[], next: readonly DayGroup[]): DayGroup[] {
  if (next.length === 0) return [...base];
  const last = base[base.length - 1];
  if (last !== undefined && last.date === next[0]!.date) {
    return [
      ...base.slice(0, -1),
      { date: last.date, matches: [...last.matches, ...next[0]!.matches] },
      ...next.slice(1),
    ];
  }
  return [...base, ...next];
}

/** 앞(과거 쪽)에 붙인다. */
export function prependGroups(base: readonly DayGroup[], prev: readonly DayGroup[]): DayGroup[] {
  if (prev.length === 0) return [...base];
  const first = base[0];
  const tail = prev[prev.length - 1]!;
  if (first !== undefined && first.date === tail.date) {
    return [
      ...prev.slice(0, -1),
      { date: first.date, matches: [...tail.matches, ...first.matches] },
      ...base.slice(1),
    ];
  }
  return [...prev, ...base];
}

/**
 * 클라이언트 필터 — 팀은 서버가 못 걸러 이름으로 거른다. 리그는 서버 파라미터가 걸렀지만
 * 안전망으로 `leagueInfo` 도 확인한다(네이티브 `_applyFilters`). '오늘 이후' 는 오늘 이전
 * 날짜를 뺀다.
 */
export function applyClientFilters(
  matches: readonly ScheduleMatch[],
  f: ScheduleFilter,
  opts: { today: string; leagueName: string | null },
): ScheduleMatch[] {
  const allLeagues = f.league === ALL_LEAGUES;
  return matches.filter((m) => {
    if (f.sort === 2) {
      if (m.date === null || m.date < opts.today) return false;
    }
    if (!allLeagues && opts.leagueName !== null && m.leagueInfo !== '' && m.leagueInfo !== opts.leagueName) {
      return false;
    }
    if (f.teams.length > 0 && !f.teams.includes(m.teamA.teamName) && !f.teams.includes(m.teamB.teamName)) {
      return false;
    }
    return true;
  });
}

/**
 * 목록을 어느 날짜에서 시작하는가. 보는 달이 이번 달이면 **오늘**(월초부터 보이면 끝난 경기만
 * 화면을 채운다), 다른 달이면 그 달 1일. 캘린더에서 날짜를 눌렀으면 그 날짜.
 */
export function anchorDate(opts: { date: string | null; month: string; today: string }): string {
  if (opts.date !== null) return opts.date;
  return monthOf(opts.today) === opts.month ? opts.today : `${opts.month}-01`;
}

/** 화면 방향(최근순이면 뒤집는다). 같은 날 안의 경기도 함께 뒤집는다(네이티브가 페이지째 뒤집는다). */
export function orient(groups: readonly DayGroup[], sort: ScheduleFilter['sort']): DayGroup[] {
  if (sort !== 0) return [...groups];
  return [...groups].reverse().map((g) => ({ date: g.date, matches: [...g.matches].reverse() }));
}

/**
 * 처음 보여 줄 날짜 그룹의 인덱스(화면 방향 기준).
 *
 * 앵커가 **오늘**이면 네이티브 `_findTargetDate` 와 같이 '오늘 이하 중 가장 가까운 날'이다
 * (오늘 경기가 없으면 직전 경기일 — 월초가 아니다). 전부 미래면 가장 이른 그룹.
 * 다른 앵커(다른 달 1일·캘린더에서 고른 날)는 앵커 이상(최근순이면 이하)인 첫 그룹이다.
 */
export function anchorIndex(
  oriented: readonly DayGroup[],
  anchor: string,
  sort: ScheduleFilter['sort'],
  isToday = false,
): number {
  if (isToday && sort === 1) {
    let last = -1;
    oriented.forEach((g, i) => {
      if (g.date !== null && g.date <= anchor) last = i;
    });
    if (last >= 0) return last;
  }
  const i = oriented.findIndex((g) => g.date !== null && (sort === 0 ? g.date <= anchor : g.date >= anchor));
  return i < 0 ? 0 : i;
}
