/**
 * 선수 일정 — 서버 응답(`GET /api/mobile/players/{id}/schedule`, 2026-12-08 배포) → 화면 모델.
 *
 * 서버가 공식 경기(`MATCH`)·승인된 팬 일정·(로그인이면) 내가 제보한 검토 중 일정(`FAN`)을 한 번에 준다.
 * 이 파일은 **순수 함수**만 둔다(호출은 `ui/tabs/ScheduleTab` 이 한다).
 *
 * 시각: 서버의 `date`·`time` 은 **KST 벽시계**다. 시각이 있으면 KST 순간으로 보고 기기 시간대(쿠키 오프셋)로
 * 옮겨 그린다 — 오늘 판정(`todayKey`)이 기기 시간대라 이쪽을 안 옮기면 한 화면에서 어긋난다. 시각이 없는
 * 일정(시간 미정)은 순간이 없어 서버가 준 날짜를 그대로 쓴다(달력 날짜는 시간대로 옮길 수 없다).
 */
import type { PlayerScheduleItem } from 'warding-api';
import type { PlayerScheduleReportCategory } from 'warding-api/server';

import { resolveImageUrl } from '../format';
import { REPORT_KIND_CATEGORY, addDays, kstDateKey, kstTime } from './rules';
import type { ReportKind, ScheduleCategory, ScheduleEvent } from './types';

/** 서버 `category` 원문 ↔ 제보 시트 종류. 서버가 받는 다섯 값이 전부다. */
export const REPORT_KIND_SERVER: Record<ReportKind, PlayerScheduleReportCategory> = {
  broadcast: 'BROADCAST',
  fanmeeting: 'FANMEET',
  support: 'FAN_SUPPORT',
  collab: 'COLLAB',
  interview: 'INTERVIEW',
};

const SERVER_KIND: Record<string, ReportKind> = Object.fromEntries(
  Object.entries(REPORT_KIND_SERVER).map(([k, v]) => [v, k as ReportKind]),
);

/** 팬 일정의 화면 종류 — 제보 시트와 같은 접는 규칙을 쓴다. 모르는 값은 `event`. */
export function fanCategory(serverCategory: string | null): ScheduleCategory {
  const kind = serverCategory === null ? undefined : SERVER_KIND[serverCategory];
  return kind === undefined ? 'event' : REPORT_KIND_CATEGORY[kind];
}

/**
 * 서버가 한 번에 주는 기간은 **최대 62일**(63일째는 400 — 실측 2026-12-08)이다. 지난 일정 2주 + 앞으로 48일
 * (화면의 "4주" 기본 구간 + 더 보기)을 받는다. 일정 서버는 KST 날짜를 받으므로 기기 날짜로 근사한다(하루 안팎).
 */
export const PAST_DAYS = 14;
export const RANGE_DAYS = 62;

export function scheduleRange(todayKey: string): { from: string; to: string } {
  const from = addDays(todayKey, -PAST_DAYS);
  return { from, to: addDays(from, RANGE_DAYS) };
}

/** KST 날짜·시각 → 기기 시간대의 날짜·시각. 시각이 없으면 날짜를 그대로 둔다. */
function localize(date: string, time: string | null, utcOffset: number): { date: string; time: string | null } {
  if (time === null) return { date, time };
  const at = new Date(`${date}T${time}:00+09:00`);
  if (Number.isNaN(at.getTime())) return { date, time };
  return { date: kstDateKey(at, utcOffset), time: kstTime(at, utcOffset) };
}

/**
 * 경기 제목은 `1주 차 | MKOI vs KC` 꼴이고 `category` 는 리그명(`LEC`)이다(실측 2026-12-08) — 둘을 부제로 쓴다.
 * 제목은 팀 로고 줄로 대신 그리므로 `|` 앞쪽(라운드)만 꺼낸다. 형식이 다르면 리그명만.
 */
function matchSubtitle(item: PlayerScheduleItem): string | null {
  const bar = item.title.indexOf('|');
  const stage = bar > 0 ? item.title.slice(0, bar).trim() : '';
  const text = [item.category ?? '', stage].filter((x) => x !== '').join(' · ');
  return text === '' ? null : text;
}

export function toScheduleEvent(item: PlayerScheduleItem, utcOffset: number, apiHost: string): ScheduleEvent {
  const { date, time } = localize(item.date, item.time, utcOffset);
  const base = { date, time, endTime: null, reporter: null };
  if (item.type === 'MATCH') {
    const m = item.match;
    const side = (t: { code: string; imageUrl: string | null }) => ({
      code: t.code,
      logoUrl: resolveImageUrl(t.imageUrl, apiHost),
    });
    return {
      ...base,
      id: `match-${item.id}`,
      origin: 'official',
      category: 'match',
      title: item.title,
      versus: m === null ? null : { home: side(m.blue), away: side(m.red) },
      subtitle: matchSubtitle(item),
      place: null,
      link: null,
      status: 'published',
    };
  }
  return {
    ...base,
    id: `fan-${item.id}`,
    origin: 'fan',
    category: fanCategory(item.category),
    title: item.title,
    versus: null,
    subtitle: null,
    place: item.place === null || item.place.trim() === '' ? null : item.place,
    link: item.sourceUrl === null || item.sourceUrl.trim() === '' ? null : item.sourceUrl,
    // 검토 중(`PENDING`)은 제보한 본인에게만 온다. 값 목록이 스펙에 없어 그 한 값만 가른다.
    status: item.status !== null && item.status.toUpperCase() === 'PENDING' ? 'pending' : 'published',
  };
}

export function toScheduleEvents(items: readonly PlayerScheduleItem[], utcOffset: number, apiHost: string): ScheduleEvent[] {
  return items.map((i) => toScheduleEvent(i, utcOffset, apiHost));
}
