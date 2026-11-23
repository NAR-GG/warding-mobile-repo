/**
 * 일정 화면 URL. 상태가 전부 쿼리라 이동은 링크 하나로 끝난다. `filterQs` 는
 * `filterQuery(filter)` 의 결과(리그·시즌·정렬·팀) — 이동해도 필터가 유지된다.
 */
export const scheduleHref = (q: { month: string; date?: string; filterQs: string }) =>
  `/schedule?month=${q.month}${q.date ? `&date=${q.date}` : ''}&${q.filterQs}`;
