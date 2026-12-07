/**
 * 선수 일정 탭의 데이터 모양 — 직렬화 가능한 값만 둔다(서버 컴포넌트 → 클라이언트 경계를 넘는다).
 *
 * 날짜·시각은 `Date` 가 아니라 **KST 기준 문자열**(`YYYY-MM-DD`·`HH:mm`)이다.
 * 서버와 브라우저의 시간대가 달라도 같은 날에 묶이고, 하이드레이션 불일치가 없다.
 */

/** 화면에 보이는 종류. 필터 칩과 카드 오른쪽 라벨이 쓴다. */
export const SCHEDULE_CATEGORIES = ['match', 'broadcast', 'event', 'support'] as const;
export type ScheduleCategory = (typeof SCHEDULE_CATEGORIES)[number];

/** 공식(운영 입력·경기 API) / 팬 제보(검수 뒤 공개). */
export type ScheduleOrigin = 'official' | 'fan';

/** `published` 는 모두에게, `pending` 은 제보한 본인에게만 보인다(spec 사용자 흐름 4). */
export type ScheduleStatus = 'published' | 'pending';

export type ScheduleTeam = { code: string; logoUrl: string | null };

export type ScheduleEvent = {
  id: string;
  origin: ScheduleOrigin;
  category: ScheduleCategory;
  /** KST `YYYY-MM-DD`. */
  date: string;
  /** KST `HH:mm`. 시간 미정이면 null. */
  time: string | null;
  endTime: string | null;
  title: string;
  /** 경기면 양 팀(제목 대신 `A vs B` 로 그린다). */
  versus: { home: ScheduleTeam; away: ScheduleTeam } | null;
  /** 경기의 `WORLDS 스위스 · 단판` 같은 부제. */
  subtitle: string | null;
  place: string | null;
  link: string | null;
  reporter: string | null;
  status: ScheduleStatus;
};

/** 제보 시트에서 고르는 종류 — 화이트리스트(⑤). 화면 종류로 접어서 보인다. */
export const REPORT_KINDS = ['broadcast', 'fanmeeting', 'support', 'collab', 'interview'] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

export type ScheduleReport = {
  kind: ReportKind;
  title: string;
  /** `YYYY-MM-DD`. */
  date: string;
  /** `HH:mm` 또는 빈 문자열. */
  time: string;
  place: string;
  link: string;
};
