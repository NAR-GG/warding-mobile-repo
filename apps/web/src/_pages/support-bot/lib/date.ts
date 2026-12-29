/** 달력에서 고를 수 있는 가장 오래된 날(오늘 포함 며칠 전까지). 발송 기록 표가 커서 서버도 넉넉히 60일까지만 본다. */
export const MAX_PAST_DAYS = 30;

const pad = (n: number) => String(n).padStart(2, '0');

/** `<input type="date">` 가 쓰는 `YYYY-MM-DD`. 기기의 현지 날짜 기준이다(`toISOString` 은 UTC 라서 쓰지 않는다). */
export function toDateInput(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function dateLimits(now: Date = new Date()): { min: string; max: string } {
  const min = new Date(now.getFullYear(), now.getMonth(), now.getDate() - MAX_PAST_DAYS);
  return { min: toDateInput(min), max: toDateInput(now) };
}

/** 고른 날짜를 채팅에 보일 말로("12월 28일"). */
export function formatDateKo(value: string): string {
  const [, month, day] = value.split('-').map(Number);
  return `${month}월 ${day}일`;
}
