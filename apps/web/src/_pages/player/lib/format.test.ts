import test from 'node:test';
import assert from 'node:assert/strict';

import { createTestTx } from '../../../shared/i18n/index.testing';

import {
  agoLabel,
  bestOfLabel,
  ddayLabel,
  daysUntil,
  formatClock,
  formatMonthDay,
  formatMonthDayWeekday,
  gameKda,
  oneDecimal,
  positionFromRole,
  resolveImageUrl,
  stakeParts,
  tierCrest,
  winLossParts,
} from './format';

const tx = (locale: 'ko' | 'en') => createTestTx(locale, 'player');
const t = tx('ko');

test('KDA: 데스 0 은 1 로 나눈다', () => {
  assert.equal(gameKda(5, 0, 5), 10);
  assert.equal(gameKda(4, 2, 2), 3);
  assert.equal(oneDecimal(2.5), '2.5');
});

test('승패: 둘 다 0 이면 null, 승 부분만 가른다', () => {
  assert.equal(winLossParts(0, 0, t), null);
  assert.deepEqual(winLossParts(3, 2, t), { win: '3승', rest: ' 2패' });
});

test('포지션: 별칭을 같은 한글로, 모르면 원문', () => {
  assert.equal(positionFromRole('Top', t), '탑');
  assert.equal(positionFromRole('adc', t), '원딜');
  assert.equal(positionFromRole('Utility', t), '서폿');
  assert.equal(positionFromRole('Flex', t), 'Flex');
});

test('시각은 KST 로 그린다 (서버가 UTC 여도)', () => {
  const d = new Date('2026-11-07T01:06:38Z'); // KST 10:06
  assert.equal(formatClock(d), '10:06');
  assert.equal(formatMonthDay(d), '11월 7일');
  assert.equal(formatMonthDayWeekday(d), '11월 7일 (토)');
  // 자정 경계: UTC 15:30 = KST 다음 날 00:30
  assert.equal(formatMonthDay(new Date('2026-11-07T15:30:00Z')), '11월 8일');
});

test('영어: 날짜·승패·상대 시각·몇 선승', () => {
  const te = tx('en');
  const d = new Date('2026-11-07T01:06:38Z');
  assert.equal(formatMonthDay(d, 'en'), 'Nov 7');
  assert.equal(formatMonthDayWeekday(d, 'en'), 'Sat, Nov 7');
  assert.deepEqual(winLossParts(3, 2, te), { win: '3W', rest: ' 2L' });
  const now = new Date('2026-11-20T00:00:00Z');
  assert.equal(agoLabel(new Date(now.getTime() - 5 * 60_000), now, te), '5m ago');
  assert.equal(bestOfLabel(1, te), 'Bo1');
  assert.equal(bestOfLabel(3, te), 'Bo3');
  assert.equal(positionFromRole('adc', te), 'ADC');
});

test('상대 시각 경계', () => {
  const now = new Date('2026-11-20T00:00:00Z');
  const ago = (ms: number) => agoLabel(new Date(now.getTime() - ms), now, t);
  assert.equal(ago(30_000), '방금 전');
  assert.equal(ago(5 * 60_000), '5분 전');
  assert.equal(ago(3 * 3_600_000), '3시간 전');
  assert.equal(ago(2 * 86_400_000), '2일 전');
  assert.equal(ago(10 * 86_400_000), '2026.11.10');
  assert.equal(agoLabel(null, now, t), '');
  // 미래는 방금 전으로 접는다
  assert.equal(agoLabel(new Date(now.getTime() + 60_000), now, t), '방금 전');
});

test('D-day: KST 달력 날짜 기준, 지났으면 null', () => {
  const now = new Date('2026-11-07T14:00:00Z'); // KST 11/7 23:00
  assert.equal(daysUntil(new Date('2026-11-07T16:00:00Z'), now), 1); // KST 11/8 01:00
  assert.equal(daysUntil(new Date('2026-11-07T01:00:00Z'), now), 0);
  assert.equal(daysUntil(new Date('2026-11-06T01:00:00Z'), now), null);
  assert.equal(ddayLabel(0), 'D-DAY');
  assert.equal(ddayLabel(3), 'D-3');
});

test('몇 판 몇 선승', () => {
  assert.equal(bestOfLabel(1, t), '단판');
  assert.equal(bestOfLabel(0, t), '단판');
  assert.equal(bestOfLabel(3, t), '3판 2선승');
  assert.equal(bestOfLabel(5, t), '5판 3선승');
});

test('걸린 것 라벨은 첫 공백에서 가른다', () => {
  assert.deepEqual(stakeParts('결승 진출'), { head: '결승 ', bold: '진출' });
  assert.deepEqual(stakeParts('우승'), { head: '우승', bold: '' });
});

test('티어 문장', () => {
  assert.deepEqual(tierCrest('Master 75LP'), { asset: 'master', label: 'M 75LP' });
  assert.deepEqual(tierCrest('gm 900 LP'), { asset: 'grandmaster', label: 'GM 900 LP' });
  assert.equal(tierCrest('Unranked'), null);
  assert.equal(tierCrest(null), null);
});

test('이미지 주소: 상대 경로·http 보정', () => {
  const h = 'https://api.nar.kr';
  assert.equal(resolveImageUrl('/img/a.png', h), 'https://api.nar.kr/img/a.png');
  assert.equal(resolveImageUrl('http://x/y.png', h), 'https://x/y.png');
  assert.equal(resolveImageUrl('https://x/y.png', h), 'https://x/y.png');
  assert.equal(resolveImageUrl(null, h), null);
});
