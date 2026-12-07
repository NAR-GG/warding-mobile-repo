import assert from 'node:assert/strict';
import { test } from 'node:test';

import { timeAgo } from './timeAgo';

/**
 * 경계값 회귀 테스트.
 *
 * Dart `ratingTimeAgo` 와 **분기 경계가 같은지**를 지킨다. 같은 글이 목록(웹)과
 * 상세(네이티브)에서 다른 시각을 말하면 안 되는데, 타입 체크로는 잡히지 않는다.
 * Dart 쪽을 고치면 이 테스트의 기대값도 같이 본다.
 */

const now = new Date('2026-11-19T12:00:00Z');
const ago = (ms: number) => new Date(now.getTime() - ms);

const SEC = 1_000;
const MIN = 60 * SEC;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

test('null 이면 빈 문자열', () => {
  assert.equal(timeAgo(null, now), '');
});

test('1분 미만은 방금 전', () => {
  assert.equal(timeAgo(ago(0), now), '방금 전');
  assert.equal(timeAgo(ago(59 * SEC), now), '방금 전');
});

test('1분 ~ 59분은 분 단위', () => {
  assert.equal(timeAgo(ago(MIN), now), '1분 전');
  assert.equal(timeAgo(ago(59 * MIN), now), '59분 전');
});

test('1시간 ~ 23시간은 시간 단위', () => {
  assert.equal(timeAgo(ago(HOUR), now), '1시간 전');
  assert.equal(timeAgo(ago(23 * HOUR), now), '23시간 전');
});

test('1일 ~ 6일은 일 단위', () => {
  assert.equal(timeAgo(ago(DAY), now), '1일 전');
  assert.equal(timeAgo(ago(6 * DAY), now), '6일 전');
});

/* 날짜 표기는 **KST 고정**(`formatDate` 참고)이다. 픽스처는 KST 정오를 UTC 로 만들어 어느 기기 타임존에서도 같은 결과가 나온다. */
const localNoon = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d, 3)); // KST 정오

test('7일부터는 날짜 표기', () => {
  const base = localNoon(2026, 11, 19);
  assert.equal(timeAgo(localNoon(2026, 11, 12), base), '2026.11.12');
});

test('월·일이 한 자리면 0 을 채운다', () => {
  const base = localNoon(2026, 11, 19);
  assert.equal(timeAgo(localNoon(2026, 1, 5), base), '2026.01.05');
});

test('미래 시각은 방금 전으로 접는다', () => {
  // 서버·기기 시계가 어긋나면 음수가 나온다. "-0분 전" 같은 표기를 막는다.
  assert.equal(timeAgo(new Date(now.getTime() + HOUR), now), '방금 전');
});

/* ── 번역 ── 라벨은 메시지(`timeAgo.*`)에서 온다. 경계는 한국어와 같다. */

import { createTranslator } from 'next-intl';

import en from '../../i18n/messages/en.json';
import ko from '../../i18n/messages/ko.json';
import type { Translate } from './timeAgo';

const tr = (locale: 'ko' | 'en') =>
  createTranslator({ locale, messages: locale === 'ko' ? ko : en }) as unknown as Translate;

test('번역 — 영어 라벨(Dart justNow·minutesAgo·hoursAgo·daysAgo)', () => {
  const t = tr('en');
  assert.equal(timeAgo(ago(59 * SEC), now, t), 'Just now');
  assert.equal(timeAgo(ago(5 * MIN), now, t), '5m ago');
  assert.equal(timeAgo(ago(3 * HOUR), now, t), '3h ago');
  assert.equal(timeAgo(ago(6 * DAY), now, t), '6d ago');
});

test('번역 — 한국어 메시지가 번역 없는 경로와 같은 문자열이다', () => {
  const t = tr('ko');
  for (const ms of [0, MIN, 59 * MIN, HOUR, 23 * HOUR, DAY, 6 * DAY]) {
    assert.equal(timeAgo(ago(ms), now, t), timeAgo(ago(ms), now));
  }
});

test('번역 — 7일 이상 날짜는 언어와 무관하다', () => {
  assert.equal(timeAgo(ago(8 * DAY), now, tr('en')), timeAgo(ago(8 * DAY), now));
});

test('날짜 표기는 KST 로 고정 — 서버(UTC)에서도 KST 새벽 글이 전날로 보이지 않는다 (회귀)', () => {
  const base = new Date('2026-12-20T00:00:00Z');
  assert.equal(timeAgo(new Date('2026-12-01T18:00:00Z'), base), '2026.12.02'); // KST 12-02 03:00
  assert.equal(timeAgo(new Date('2026-12-01T14:59:59Z'), base), '2026.12.01'); // KST 12-01 23:59:59
  assert.equal(timeAgo(new Date('2026-12-01T15:00:00Z'), base), '2026.12.02'); // KST 자정 경계
  assert.equal(timeAgo(new Date('2025-12-31T15:00:00Z'), base), '2026.01.01'); // 연 경계
});
