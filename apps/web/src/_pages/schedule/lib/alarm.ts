// 경기 알림 벨을 그릴 리그인가 — Dart `LeagueMeta.alarmEnabled`.

import type { FilterLeague } from 'warding-api';

/** 서버가 리그 메타(`alarm`)를 못 줬을 때의 폴백 — Dart `LeagueMeta.fallbackAlarmLeagues`. */
export const FALLBACK_ALARM_LEAGUES: ReadonlySet<string> = new Set([
  'LCK',
  'MSI',
  'EWC',
  'KESPA',
  'ASIAN_GAMES',
  'DEMACIA_CUP',
]);

/** 알림 가능 리그 코드 집합. `alarm` 이 하나라도 채워져 있으면 서버 값만 믿는다. */
export function alarmLeagueCodes(
  leagues: readonly Pick<FilterLeague, 'code' | 'alarm'>[],
): ReadonlySet<string> {
  if (!leagues.some((l) => l.alarm !== null)) return FALLBACK_ALARM_LEAGUES;
  return new Set(leagues.filter((l) => l.alarm === true).map((l) => l.code));
}

/** `leagueInfo` 의 첫 단어(대문자)로 판정한다. 예: `"LCK 2026 Split 1"` → `LCK`. */
export function isAlarmLeague(leagueInfo: string, codes: ReadonlySet<string>): boolean {
  const first = leagueInfo.trim().toUpperCase().split(/\s+/)[0] ?? '';
  return codes.has(first);
}
