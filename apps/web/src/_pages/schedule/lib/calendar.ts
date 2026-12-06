// 일정 화면의 순수 날짜 계산. 날짜는 전부 `YYYY-MM-DD` 문자열이다 —
// 서버(UTC)와 브라우저 시간대가 달라 `Date` 를 들고 다니면 하루씩 어긋난다.

import { DEFAULT_UTC_OFFSET_MINUTES, dateKeyAt } from '@/shared/lib';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * 기기 시간대 기준 오늘(`YYYY-MM-DD`). SSR 서버는 UTC 라 `offsetMinutes`(네이티브가 쿠키로 알려 준
 * 기기 UTC 오프셋)를 더해 옮긴다. 생략하면 KST — 이름의 `Kst` 는 기본값이 KST 였던 때의 것이다.
 */
export function todayKst(now: Date = new Date(), offsetMinutes: number = DEFAULT_UTC_OFFSET_MINUTES): string {
  return dateKeyAt(now, offsetMinutes);
}

export const monthOf = (date: string) => date.slice(0, 7);

export function isValidDate(s: unknown): s is string {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function isValidMonth(s: unknown): s is string {
  return typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
}

export function shiftMonth(month: string, delta: number): string {
  const y = Number(month.slice(0, 4));
  const m = Number(month.slice(5, 7)) - 1 + delta;
  return `${y + Math.floor(m / 12)}-${pad(((m % 12) + 12) % 12 + 1)}`;
}

export type WeekStart = 'monday' | 'sunday';

/** 기기 설정 `calendarWeekStart` 값 → 주 시작 요일. 모르는 값·미설정은 월요일(네이티브 기본값). */
export const toWeekStart = (v: string | null): WeekStart => (v === 'sunday' ? 'sunday' : 'monday');

export const weekdayLabels = (start: WeekStart): string[] =>
  start === 'sunday' ? ['일', '월', '화', '수', '목', '금', '토'] : ['월', '화', '수', '목', '금', '토', '일'];

/** 요일 번역 키(`schedule.weekMon` …). 화면은 이 키로 번역하고, 위 한국어 라벨은 테스트·폴백용이다. */
export type WeekdayKey = 'weekMon' | 'weekTue' | 'weekWed' | 'weekThu' | 'weekFri' | 'weekSat' | 'weekSun';

export const weekdayKeys = (start: WeekStart): WeekdayKey[] =>
  start === 'sunday'
    ? ['weekSun', 'weekMon', 'weekTue', 'weekWed', 'weekThu', 'weekFri', 'weekSat']
    : ['weekMon', 'weekTue', 'weekWed', 'weekThu', 'weekFri', 'weekSat', 'weekSun'];

/** 날짜에 `n` 일을 더한다(`YYYY-MM-DD`, UTC 계산이라 시간대에 안 흔들린다). */
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * 월 격자 — 네이티브처럼 **항상 6주(42칸)** 이고 앞뒤는 인접 달 날짜로 채운다.
 * 주 시작은 기기 설정(`calendarWeekStart`)을 따른다.
 */
export function monthGrid(month: string, start: WeekStart = 'monday'): string[] {
  const first = `${month}-01`;
  const dow = new Date(`${first}T00:00:00Z`).getUTCDay(); // 0=일
  const lead = start === 'sunday' ? dow : (dow + 6) % 7;
  const from = addDays(first, -lead);
  return Array.from({ length: 42 }, (_, i) => addDays(from, i));
}

/** 월 격자에서 `focus` 가 든 한 주(7칸). 격자에 없으면 첫 주. 캘린더를 접었을 때 보여 준다. */
export function weekRow(grid: readonly string[], focus: string): string[] {
  const i = grid.indexOf(focus);
  const row = i < 0 ? 0 : Math.floor(i / 7);
  return grid.slice(row * 7, row * 7 + 7);
}

/**
 * 선택 날짜 결정: 유효한 `date` 쿼리 → 없으면 (보는 달이 이번 달이면) 오늘 →
 * 아니면 그 달의 첫 경기일 → 없으면 그 달 1일.
 */
export function pickDate(opts: {
  date: unknown;
  month: string;
  today: string;
  matchDates: readonly string[];
}): string {
  const { date, month, today, matchDates } = opts;
  if (isValidDate(date) && monthOf(date) === month) return date;
  if (monthOf(today) === month) return today;
  return [...matchDates].sort()[0] ?? `${month}-01`;
}
