/** 일정 화면 URL. 상태가 전부 쿼리라 이동은 링크 하나로 끝난다. */
export const scheduleHref = (q: { month: string; date?: string; league: string }) =>
  `/schedule?month=${q.month}${q.date ? `&date=${q.date}` : ''}&league=${encodeURIComponent(q.league)}`;
