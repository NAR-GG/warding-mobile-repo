/**
 * `league=ALL` 을 실제 리그 코드로 펼친다 — Dart `ApiConfig.mobileSchedulesUrl`.
 *
 * `/mobile/schedules` 는 일부 날짜에서 `league=ALL` 자체를 400 으로 거부하는 백엔드
 * 버그가 있어 네이티브가 'ALL' 하나뿐이면 전체 코드를 나열해 보낸다. 캘린더는 ALL 을
 * 그대로 받는다. 서버 목록을 못 받았을 때의 폴백은 Dart `fallbackLeagueCodes` 와 같다.
 */
export const FALLBACK_LEAGUE_CODES = [
  'LCK', 'LPL', 'LEC', 'LCS', 'MSI', 'WORLDS', 'EWC', 'FIRST_STAND',
  'KESPA', 'CBLOL', 'LCP', 'ASIAN_GAMES', 'DEMACIA_CUP',
] as const;

export function expandAllLeagues(
  leagues: readonly string[],
  knownCodes: readonly string[] = [],
): string[] {
  if (leagues.length !== 1 || leagues[0] !== 'ALL') return [...leagues];
  const real = [...new Set(knownCodes.filter((c) => c !== '' && c !== 'ALL'))];
  return real.length > 0 ? real : [...FALLBACK_LEAGUE_CODES];
}
