// `todayKst` 가 기기 오프셋을 따른다 — 일정 화면의 헤더 달·"오늘" 이 여기서 정해진다.
import assert from 'node:assert/strict';
import test from 'node:test';

import { monthOf, todayKst } from './calendar';

const t = (iso: string) => new Date(`${iso}Z`);

test('기본값은 KST(기존 호출 호환)', () => {
  assert.equal(todayKst(t('2026-12-07T15:00:00')), '2026-12-08');
  assert.equal(todayKst(t('2026-12-07T14:59:59')), '2026-12-07');
});

test('오프셋 6종 — 같은 순간의 오늘', () => {
  const now = t('2026-12-31T16:00:00');
  assert.equal(todayKst(now, 540), '2027-01-01');
  assert.equal(todayKst(now, 0), '2026-12-31');
  assert.equal(todayKst(now, -480), '2026-12-31');
  assert.equal(todayKst(now, 345), '2026-12-31');
  assert.equal(todayKst(now, 840), '2027-01-01');
  assert.equal(todayKst(now, -720), '2026-12-31');
});

test('월 경계: 헤더 달이 오프셋을 따른다', () => {
  const now = t('2026-11-30T20:00:00'); // KST 는 12월 1일 05:00
  assert.equal(monthOf(todayKst(now, 540)), '2026-12');
  assert.equal(monthOf(todayKst(now, 0)), '2026-11');
  assert.equal(monthOf(todayKst(now, -480)), '2026-11');
});

test('윤일: 2028-02-29 는 존재하고 2027 에는 없다', () => {
  assert.equal(todayKst(t('2028-02-28T15:00:00'), 540), '2028-02-29');
  assert.equal(todayKst(t('2027-02-28T15:00:00'), 540), '2027-03-01');
});

test('이상한 오프셋은 KST', () => {
  assert.equal(todayKst(t('2026-12-07T15:00:00'), 99999), '2026-12-08');
  assert.equal(todayKst(t('2026-12-07T15:00:00'), Number.NaN), '2026-12-08');
});
