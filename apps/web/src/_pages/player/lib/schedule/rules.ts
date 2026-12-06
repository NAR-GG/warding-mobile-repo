import { DEFAULT_UTC_OFFSET_MINUTES, dateKeyAt, timeKeyAt } from '@/shared/lib';

import type {
  ReportKind,
  ScheduleCategory,
  ScheduleEvent,
  ScheduleReport,
} from './types';

/**
 * 일정 탭에 처음 보이는 기간(주). **미결**(spec: "일정 탭에서 보여 줄 기간") 이라
 * 목업 메인 화면이 택한 4주를 기본값으로 둔다 — 바꾸려면 이 상수 하나다.
 */
export const UPCOMING_WEEKS = 4;

/** 제보 시트 종류 → 목록에서 보이는 종류. 팬 제보는 경기가 될 수 없다(경기는 공식 데이터뿐). */
export const REPORT_KIND_CATEGORY: Record<ReportKind, ScheduleCategory> = {
  broadcast: 'broadcast',
  interview: 'broadcast',
  fanmeeting: 'event',
  collab: 'event',
  support: 'support',
};

const DAY_MS = 86_400_000;

function toUtc(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

/** `YYYY-MM-DD` 에 [days] 일을 더한다(시간대 없이 달력 계산). */
export function addDays(dateKey: string, days: number): string {
  return new Date(toUtc(dateKey) + days * DAY_MS).toISOString().slice(0, 10);
}

/**
 * [Date] 를 `YYYY-MM-DD` 로 — 기기 시간대(`offsetMinutes`) 기준, 기본은 KST.
 * (이름의 `kst` 는 기본값이 KST 였던 때의 것이다 — 호출부가 쿠키 오프셋을 넘긴다.)
 */
export function kstDateKey(at: Date, offsetMinutes: number = DEFAULT_UTC_OFFSET_MINUTES): string {
  return dateKeyAt(at, offsetMinutes);
}

/** [Date] 를 `HH:mm` 으로 — 기기 시간대 기준, 기본은 KST. */
export function kstTime(at: Date, offsetMinutes: number = DEFAULT_UTC_OFFSET_MINUTES): string {
  return timeKeyAt(at, offsetMinutes);
}

/** 오늘로부터 며칠 뒤인지(오늘 0, 내일 1, 어제 -1). */
export function daysFromToday(dateKey: string, todayKey: string): number {
  return Math.round((toUtc(dateKey) - toUtc(todayKey)) / DAY_MS);
}

function compare(a: ScheduleEvent, b: ScheduleEvent): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  // 시간 미정은 그날의 맨 앞(종일 일정처럼).
  const at = a.time ?? '';
  const bt = b.time ?? '';
  if (at !== bt) return at < bt ? -1 : 1;
  return a.id < b.id ? -1 : 1;
}

export type DayGroup = { date: string; events: ScheduleEvent[] };

/** 날짜순으로 정렬해 **일정이 있는 날만** 묶는다(spec ④). */
export function groupByDate(events: readonly ScheduleEvent[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const e of [...events].sort(compare)) {
    const last = groups[groups.length - 1];
    if (last !== undefined && last.date === e.date) last.events.push(e);
    else groups.push({ date: e.date, events: [e] });
  }
  return groups;
}

/** `null` 이면 전체. */
export function filterByCategory(
  events: readonly ScheduleEvent[],
  category: ScheduleCategory | null,
): ScheduleEvent[] {
  return category === null ? [...events] : events.filter((e) => e.category === category);
}

/** 지난 것 / 기간 안 / 기간 밖(더 보기). 오늘은 "기간 안" 이다. */
export function splitByRange(
  events: readonly ScheduleEvent[],
  todayKey: string,
  weeks: number = UPCOMING_WEEKS,
): { past: ScheduleEvent[]; upcoming: ScheduleEvent[]; later: ScheduleEvent[] } {
  const limit = addDays(todayKey, weeks * 7);
  const past: ScheduleEvent[] = [];
  const upcoming: ScheduleEvent[] = [];
  const later: ScheduleEvent[] = [];
  for (const e of events) {
    if (e.date < todayKey) past.push(e);
    else if (e.date <= limit) upcoming.push(e);
    else later.push(e);
  }
  return { past, upcoming, later };
}

export type ReportErrors = Partial<Record<'kind' | 'title' | 'date' | 'link', true>>;

const TITLE_MAX = 40;
const PLACE_MAX = 40;

/** http(s) 주소만 받는다 — 스킴이 없으면 `https://` 를 붙여 본다. */
export function normalizeLink(raw: string): string | null {
  const v = raw.trim();
  if (v === '') return null;
  const withScheme = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(withScheme);
    if ((u.protocol !== 'https:' && u.protocol !== 'http:') || !u.hostname.includes('.')) return null;
    return u.toString();
  } catch {
    return null;
  }
}

/**
 * 제보 폼 검증 — 종류·제목·날짜·출처 링크가 필수다(⑤). 날짜는 오늘 이후만(지난 일정은 제보 대상이 아니다).
 * 빈 객체면 통과.
 */
export function validateReport(
  r: Partial<ScheduleReport>,
  todayKey: string,
): ReportErrors {
  const errors: ReportErrors = {};
  if (r.kind === undefined) errors.kind = true;
  const title = (r.title ?? '').trim();
  if (title === '' || [...title].length > TITLE_MAX) errors.title = true;
  const date = r.date ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < todayKey) errors.date = true;
  if (normalizeLink(r.link ?? '') === null) errors.link = true;
  return errors;
}

export const REPORT_TITLE_MAX = TITLE_MAX;
export const REPORT_PLACE_MAX = PLACE_MAX;

/** 통과한 제보를 "내 제보 · 검토 중" 카드로 만든다(본인 화면에만 얹는다 — 서버로 보내지 않는다). */
export function reportToEvent(
  r: ScheduleReport,
  id: string,
  todayKey: string,
): ScheduleEvent | null {
  if (Object.keys(validateReport(r, todayKey)).length > 0) return null;
  const link = normalizeLink(r.link);
  return {
    id,
    origin: 'fan',
    category: REPORT_KIND_CATEGORY[r.kind],
    date: r.date,
    time: r.time === '' ? null : r.time,
    endTime: null,
    title: r.title.trim(),
    versus: null,
    subtitle: null,
    place: r.place.trim() === '' ? null : r.place.trim(),
    link,
    reporter: null,
    status: 'pending',
  };
}
