/**
 * 경기 상태 판정 — Dart `core/util/match_status.dart` 와 같다.
 *
 * 서버 상태 문자열이 여러 표기로 온다(`live`·`LIVE`·`inProgress`·`in_progress`·
 * `ongoing`·`진행 중`). 한 곳에서만 판정한다.
 */
export function isLiveMatchStatus(status: string): boolean {
  const s = status.toLowerCase();
  return (
    s.includes('live') ||
    s.includes('inprogress') ||
    s.includes('in_progress') ||
    s.includes('ongoing') ||
    status.includes('진행')
  );
}

/** 진행 중 세트 번호. 끝난 세트 수와 받아 둔 세트 수 중 큰 쪽의 다음이다(1~99). */
export function liveSetNumber(homeScore: number, awayScore: number, setsPlayed = 0): number {
  const ended = homeScore + awayScore;
  const base = ended > setsPlayed ? ended : setsPlayed;
  return Math.min(99, Math.max(1, base + 1));
}
