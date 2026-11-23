/**
 * 선수 페이지 표기 헬퍼 — Flutter `player_parts.dart`·`player_next_match_card.dart`·
 * `rating_mapping.dart`·`player_detail.dart`(`tierCrest`) 의 복제다.
 *
 * Dart 와 코드를 공유하지 않으므로 **한쪽을 고치면 반드시 다른 쪽도 본다.**
 * 라벨은 `t`(`player` 네임스페이스 번역 함수)로 받는다 — 값은 `app_ko.arb`·`app_en.arb` 를 따른다.
 *
 * **시각은 전부 KST 로 그린다.** Dart 는 `toLocal()` 로 기기 시간대를 쓰지만
 * 이쪽은 서버 컴포넌트라 "로컬" 이 서버의 시간대(Vercel 은 UTC)다 — 그대로 쓰면
 * 경기 시각이 9시간 어긋난다. 앱 사용자가 한국에 몰려 있어 KST 로 고정한다.
 */

import type { Locale, Tx } from '@/shared/i18n';

export const oneDecimal = (v: number): string => v.toFixed(1);

/** Dart `NumberFormat.decimalPattern()` — 천 단위 쉼표. */
export const formatCount = (n: number): string =>
  new Intl.NumberFormat('en-US').format(n);

/** Dart `NumberFormat.compact(locale: ko)..significantDigits = 2`. */
export const compactNumber = (n: number, locale: Locale = 'ko'): string =>
  new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    notation: 'compact',
    maximumSignificantDigits: 2,
  }).format(n);

export const gameKda = (k: number, d: number, a: number): number =>
  (k + a) / (d === 0 ? 1 : d);

/** `{wins}승 {losses}패`. */
export const winLossLabel = (wins: number, losses: number, t: Tx): string =>
  t('winLoss', { wins, losses });

/** 승 부분만 색을 입히려고 첫 공백에서 가른다(Dart `WinLossText`). 둘 다 0 이면 null. */
export function winLossParts(
  wins: number,
  losses: number,
  t: Tx,
): { win: string; rest: string } | null {
  if (wins + losses === 0) return null;
  const text = winLossLabel(wins, losses, t);
  const i = text.indexOf(' ');
  return i < 0 ? { win: text, rest: '' } : { win: text.slice(0, i), rest: text.slice(i) };
}

/** 포지션 한글명. 모르는 값은 그대로(Dart `positionFromRole`). */
export function positionFromRole(role: string, t: Tx): string {
  switch (role.toUpperCase()) {
    case 'TOP':
      return t('laneTop');
    case 'JUNGLE':
      return t('laneJungle');
    case 'MID':
    case 'MIDDLE':
      return t('laneMid');
    case 'BOTTOM':
    case 'BOT':
    case 'ADC':
      return t('laneBot');
    case 'SUPPORT':
    case 'UTILITY':
      return t('laneSupport');
    default:
      return role;
  }
}

/** 지표 키 → 라벨(Dart `_StatGrid.label`). */
export function statLabel(key: string, t: Tx): string {
  switch (key) {
    case 'KDA':
      return t('statKda');
    case 'KP':
      return t('statKp');
    case 'DPM':
      return t('statDpm');
    case 'CSPM':
      return t('statCspm');
    case 'GD15':
      return t('statGd15');
    case 'VSPM':
      return t('statVspm');
    default:
      return key;
  }
}

/** 지표 값 표기(Dart `_StatGrid.value`). `round` 는 반올림이다(음수는 0 에서 먼 쪽). */
export function statValue(key: string, v: number): string {
  // Dart `round()` 는 0 에서 먼 쪽으로 반올림한다(-2.5 → -3). JS `Math.round` 는 아니다.
  const r = Math.sign(v) * Math.round(Math.abs(v));
  switch (key) {
    case 'KP':
      return `${r}%`;
    case 'DPM':
      return `${r}`;
    case 'GD15':
      return `${v >= 0 ? '+' : ''}${r}`;
    default:
      return oneDecimal(v);
  }
}

// ── 시각 (KST) ─────────────────────────────────────────

const KST = 'Asia/Seoul';

function kstParts(d: Date) {
  const parts = new Intl.DateTimeFormat('ko-KR', {
    timeZone: KST,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return {
    year: Number(get('year')),
    month: Number(get('month')),
    day: Number(get('day')),
    weekday: get('weekday'),
    hour: get('hour').padStart(2, '0'),
    minute: get('minute').padStart(2, '0'),
  };
}

/** `11월 7일`(en `Nov 7`) — Dart `DateFormat.MMMd(locale)`. */
export function formatMonthDay(d: Date, locale: Locale = 'ko'): string {
  if (locale === 'en') {
    return new Intl.DateTimeFormat('en-US', { timeZone: KST, month: 'short', day: 'numeric' }).format(d);
  }
  const p = kstParts(d);
  return `${p.month}월 ${p.day}일`;
}

/** `11월 7일 (금)`(en `Fri, Nov 7`) — Dart `DateFormat.MMMEd(locale)`. */
export function formatMonthDayWeekday(d: Date, locale: Locale = 'ko'): string {
  if (locale === 'en') {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: KST,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(d);
  }
  const p = kstParts(d);
  return `${p.month}월 ${p.day}일 (${p.weekday})`;
}

/** `HH:mm`. */
export function formatClock(d: Date): string {
  const p = kstParts(d);
  return `${p.hour}:${p.minute}`;
}

/**
 * 상대 시각 — Dart `ratingTimeAgo`. 1분 미만 방금 전, 60분 미만 N분 전,
 * 24시간 미만 N시간 전, 7일 미만 N일 전, 그 이상은 `YYYY.MM.DD`(KST).
 */
export function agoLabel(time: Date | null, now: Date, t: Tx): string {
  if (time === null) return '';
  const minutes = Math.floor(Math.max(now.getTime() - time.getTime(), 0) / 60_000);
  if (minutes < 1) return t('justNow');
  if (minutes < 60) return t('minutesAgo', { minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t('hoursAgo', { hours });
  const days = Math.floor(hours / 24);
  if (days < 7) return t('daysAgo', { days });
  const p = kstParts(time);
  return `${p.year}.${String(p.month).padStart(2, '0')}.${String(p.day).padStart(2, '0')}`;
}

/** 달력 날짜 차이(KST). 지났으면 null — Dart `daysUntil`. */
export function daysUntil(at: Date, now: Date): number | null {
  const a = kstParts(at);
  const b = kstParts(now);
  const d = Math.round(
    (Date.UTC(a.year, a.month - 1, a.day) - Date.UTC(b.year, b.month - 1, b.day)) /
      86_400_000,
  );
  return d < 0 ? null : d;
}

export const ddayLabel = (days: number): string => (days === 0 ? 'D-DAY' : `D-${days}`);

/** 단판이면 '단판', 아니면 `{n}판 {m}선승`. */
export const bestOfLabel = (bestOf: number, t: Tx): string =>
  bestOf <= 1 ? t('singleGame') : t('bestOf', { games: bestOf, wins: Math.floor(bestOf / 2) + 1 });

/** 걸린 것 라벨을 첫 공백에서 갈라 뒷부분만 굵게(Dart `stakeSpan`). */
export function stakeParts(label: string): { head: string; bold: string } {
  const i = label.indexOf(' ');
  return i < 0 ? { head: label, bold: '' } : { head: label.slice(0, i + 1), bold: label.slice(i + 1) };
}

// ── 솔랭 티어 ──────────────────────────────────────────

const CREST_TIERS: Record<string, [asset: string, short: string]> = {
  iron: ['iron', 'I'],
  bronze: ['bronze', 'B'],
  silver: ['silver', 'S'],
  gold: ['gold', 'G'],
  platinum: ['platinum', 'P'],
  emerald: ['emerald', 'E'],
  diamond: ['diamond', 'D'],
  master: ['master', 'M'],
  grandmaster: ['grandmaster', 'GM'],
  gm: ['grandmaster', 'GM'],
  challenger: ['challenger', 'C'],
  ch: ['challenger', 'C'],
};

/**
 * `Master 75LP` → `{ asset: 'master', label: 'M 75LP' }`. 모르는 티어는 null
 * (호출부가 원문을 그린다). Dart `PlayerSoloAccount.tierCrest`.
 */
export function tierCrest(tier: string | null): { asset: string; label: string } | null {
  const parts = (tier ?? '').trim().split(/\s+/);
  const hit = CREST_TIERS[(parts[0] ?? '').toLowerCase()];
  if (hit === undefined) return null;
  return { asset: hit[0], label: [hit[1], ...parts.slice(1)].join(' ') };
}

// ── 이미지 ─────────────────────────────────────────────

/** Dart `resolveImageUrl` — 구현은 `shared/lib` 에 있다(내 선수 화면도 쓴다). */
export { resolveImageUrl } from '@/shared/lib';

// ── 챔피언 표 ──────────────────────────────────────────

export type ChampionSort = 'solo' | 'worlds';

type ChampionCounts = {
  soloWins: number;
  soloLosses: number;
  worldsWins: number;
  worldsLosses: number;
};

/** 판 수 많은 순, 같으면 승 많은 순(Dart `sortedChampions`). 원본은 건드리지 않는다. */
export function sortChampions<T extends ChampionCounts>(list: readonly T[], by: ChampionSort): T[] {
  const games = (c: T) => (by === 'solo' ? c.soloWins + c.soloLosses : c.worldsWins + c.worldsLosses);
  const wins = (c: T) => (by === 'solo' ? c.soloWins : c.worldsWins);
  return [...list].sort((a, b) => games(b) - games(a) || wins(b) - wins(a));
}

/** 그 챔피언을 마지막으로 한 시각. 없으면 null(Dart `championLastPlayed`). */
export function latestTime(times: readonly (Date | null)[]): Date | null {
  let latest: Date | null = null;
  for (const t of times) {
    if (t !== null && (latest === null || t.getTime() > latest.getTime())) latest = t;
  }
  return latest;
}
