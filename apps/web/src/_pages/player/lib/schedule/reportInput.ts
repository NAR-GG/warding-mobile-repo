/**
 * 일정 제보 입력 검증·변환 — 서버 액션이 클라이언트 값을 믿지 않고 한 번 더 거른다(순수 함수라 테스트한다).
 * 화면 검증(`validateReport`)과 같은 규칙에서 **지난 날짜 검사만 뺀다**(서버 시계·기기 시계가 달라 오늘이 갈린다 —
 * 지난 날짜는 서버 백엔드가 판단한다).
 */
import type { PlayerScheduleReportCategory } from 'warding-api/server';

import { REPORT_PLACE_MAX, REPORT_TITLE_MAX, normalizeLink } from './rules';
import { REPORT_KIND_SERVER } from './source';
import { REPORT_KINDS, type ScheduleReport } from './types';

export type ServerReport = {
  category: PlayerScheduleReportCategory;
  title: string;
  date: string;
  time: string | null;
  place: string | null;
  sourceUrl: string;
};

const LINK_MAX = 500;

function realDate(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** 검증을 통과하면 서버가 받는 모양으로, 아니면 null. */
export function toServerReport(input: unknown): ServerReport | null {
  if (typeof input !== 'object' || input === null) return null;
  const r = input as Record<string, unknown>;
  const { kind, title, date, time, place, link } = r;
  if (typeof kind !== 'string' || !(REPORT_KINDS as readonly string[]).includes(kind)) return null;
  if (typeof title !== 'string' || typeof date !== 'string') return null;
  if (typeof time !== 'string' || typeof place !== 'string' || typeof link !== 'string') return null;

  const t = title.trim();
  if (t === '' || [...t].length > REPORT_TITLE_MAX) return null;
  if (!realDate(date)) return null;
  if (time !== '' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const p = place.trim();
  if ([...p].length > REPORT_PLACE_MAX) return null;
  const url = normalizeLink(link);
  if (url === null || url.length > LINK_MAX) return null;

  return {
    category: REPORT_KIND_SERVER[kind as ScheduleReport['kind']],
    title: t,
    date,
    time: time === '' ? null : time,
    place: p === '' ? null : p,
    sourceUrl: url,
  };
}
