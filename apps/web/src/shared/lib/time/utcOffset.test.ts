// 기기 시간대 지원의 핵심 — 쿠키 해석과 오프셋 적용 날짜 계산. 오프셋 6종 × 자정·월말·연말·윤일 경계.
import assert from 'node:assert/strict';
import test from 'node:test';

import { formatDate } from './formatDate';
import { timeAgo } from './timeAgo';
import {
  DEFAULT_UTC_OFFSET_MINUTES,
  UTC_OFFSET_COOKIE,
  dateKeyAt,
  isSameDayAt,
  normalizeUtcOffset,
  parseUtcOffset,
  shiftToOffset,
  timeKeyAt,
} from './utcOffset';

const OFFSETS = [540, 0, -480, 345, 840, -720] as const;
const utc = (iso: string) => new Date(`${iso}Z`);

test('쿠키 이름은 네이티브 `kUtcOffsetCookieName` 과 같다', () => {
  assert.equal(UTC_OFFSET_COOKIE, 'warding_utc_offset');
  assert.equal(DEFAULT_UTC_OFFSET_MINUTES, 540);
});

test('parseUtcOffset: 정수 문자열·범위 안만 받는다(6종 + 경계)', () => {
  for (const v of ['540', '0', '-480', '345', '840', '-720', '-0', '60', '-60']) {
    assert.equal(parseUtcOffset(v), Number(v) + 0, v);
  }
});

test('parseUtcOffset: 빈 값·소수·접미사·공백·범위 밖·NaN·지수·부호 이상은 KST', () => {
  const bad: (string | null | undefined)[] = [
    undefined, null, '', ' ', '540 ', ' 540', '5 40', '540abc', 'abc', '5.5', '540.0', '.5', '1e3', '0x10', '+540',
    ' 480', '480 ', '\n480', '480\n', '-480 ', '541', '-479', '1', '14', '-1', '841', '-721', '9999', '10000', '99999', '--5', '-', 'NaN', 'Infinity', '٥٤٠',
  ];
  for (const v of bad) assert.equal(parseUtcOffset(v), 540, JSON.stringify(v));
});

test('parseUtcOffset: 선행 0 은 정수로 읽는다(Dart 는 안 보내지만 해가 없다)', () => {
  assert.equal(parseUtcOffset('0540'), 540);
  assert.equal(parseUtcOffset('-0480'), -480);
});

test('normalizeUtcOffset: 숫자 입력도 같은 규칙(경계 포함)', () => {
  assert.equal(normalizeUtcOffset(840), 840);
  assert.equal(normalizeUtcOffset(841), 540);
  assert.equal(normalizeUtcOffset(-720), -720);
  assert.equal(normalizeUtcOffset(-721), 540);
  assert.equal(normalizeUtcOffset(Number.NaN), 540);
  assert.equal(normalizeUtcOffset(1.5), 540);
});

test('같은 순간이 오프셋마다 다른 날짜·시각이 된다', () => {
  const t = utc('2026-12-07T16:30:00');
  const want: Record<number, [string, string]> = {
    540: ['2026-12-08', '01:30'],
    0: ['2026-12-07', '16:30'],
    [-480]: ['2026-12-07', '08:30'],
    345: ['2026-12-07', '22:15'],
    840: ['2026-12-08', '06:30'],
    [-720]: ['2026-12-07', '04:30'],
  };
  for (const o of OFFSETS) {
    assert.deepEqual([dateKeyAt(t, o), timeKeyAt(t, o)], want[o], String(o));
  }
});

test('자정 경계: 정확히 자정이면 새 날짜, 1초 전이면 전날(오프셋 6종)', () => {
  for (const o of OFFSETS) {
    const midnightUtcMs = Date.UTC(2026, 11, 8) - o * 60_000; // 그 시간대의 12월 8일 00:00
    assert.equal(dateKeyAt(new Date(midnightUtcMs), o), '2026-12-08', `${o} 자정`);
    assert.equal(timeKeyAt(new Date(midnightUtcMs), o), '00:00', `${o} 자정`);
    assert.equal(dateKeyAt(new Date(midnightUtcMs - 1000), o), '2026-12-07', `${o} 자정 1초 전`);
    assert.equal(timeKeyAt(new Date(midnightUtcMs - 1000), o), '23:59', `${o} 자정 1초 전`);
  }
});

test('월말·연말·윤일 경계(오프셋 6종)', () => {
  const cases: [string, string][] = [
    ['2026-12-31', '2027-01-01'], // 연말 → 연초
    ['2026-11-30', '2026-12-01'], // 30일 달 말
    ['2028-02-28', '2028-02-29'], // 윤일 존재
    ['2028-02-29', '2028-03-01'], // 윤일 다음
    ['2027-02-28', '2027-03-01'], // 윤일 없음
  ];
  for (const o of OFFSETS) {
    for (const [from, to] of cases) {
      const [y, m, d] = to.split('-').map(Number) as [number, number, number];
      const startOfTo = Date.UTC(y, m - 1, d) - o * 60_000;
      assert.equal(dateKeyAt(new Date(startOfTo), o), to, `${o} ${to} 00:00`);
      assert.equal(dateKeyAt(new Date(startOfTo - 1), o), from, `${o} ${to} 00:00 직전`);
    }
  }
});

test('formatDate: 오프셋을 따르고 기본값은 KST', () => {
  const t = utc('2026-12-31T16:00:00');
  assert.equal(formatDate(t), '2027.01.01');
  assert.equal(formatDate(t, 540), '2027.01.01');
  assert.equal(formatDate(t, 0), '2026.12.31');
  assert.equal(formatDate(t, -480), '2026.12.31');
  assert.equal(formatDate(t, 345), '2026.12.31'); // 16:00 + 5:45 = 21:45
  assert.equal(formatDate(t, 840), '2027.01.01'); // 16:00 + 14:00 = 06:00 다음 날
});

test('formatDate: 네팔(+5:45)은 15분 단위가 날짜를 가른다', () => {
  assert.equal(formatDate(utc('2026-12-31T18:14:00'), 345), '2026.12.31'); // 23:59
  assert.equal(formatDate(utc('2026-12-31T18:15:00'), 345), '2027.01.01'); // 00:00
});

test('timeAgo: 7일 넘은 날짜는 오프셋을 따르고, 상대 표기는 오프셋과 무관', () => {
  const now = utc('2026-12-20T00:00:00');
  const old = utc('2026-12-01T18:00:00');
  assert.equal(timeAgo(old, now, undefined, 540), '2026.12.02');
  assert.equal(timeAgo(old, now, undefined, 0), '2026.12.01');
  assert.equal(timeAgo(old, now), '2026.12.02'); // 기본 KST
  const recent = utc('2026-12-19T23:00:00');
  for (const o of OFFSETS) assert.equal(timeAgo(recent, now, undefined, o), '1시간 전', String(o));
});

test('isSameDayAt: 같은 두 순간이 오프셋에 따라 같은 날이거나 다른 날', () => {
  const a = utc('2026-12-07T14:00:00');
  const b = utc('2026-12-07T16:00:00'); // KST 로는 23:00 / 01:00(다음 날)
  assert.equal(isSameDayAt(a, b, 540), false);
  assert.equal(isSameDayAt(a, b, 0), true);
  assert.equal(isSameDayAt(a, b, -480), true);
});

test('shiftToOffset: 이상한 오프셋은 KST 로 옮긴다', () => {
  const t = utc('2026-12-07T00:00:00');
  assert.equal(shiftToOffset(t, 99999).getTime(), t.getTime() + 540 * 60_000);
  assert.equal(shiftToOffset(t, Number.NaN).getTime(), t.getTime() + 540 * 60_000);
});
