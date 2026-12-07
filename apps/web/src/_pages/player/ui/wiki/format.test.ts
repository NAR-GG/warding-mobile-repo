import assert from 'node:assert/strict';
import test from 'node:test';

import { agoLabel, splitCareer } from './format';

const t = (key: string, values?: Record<string, string | number>) =>
  values === undefined ? key : `${key}:${values['n']}`;

test('agoLabel: 1분 미만은 방금(0·음수 포함)', () => {
  assert.equal(agoLabel(0, t), 'justNow');
  assert.equal(agoLabel(0.5, t), 'justNow');
  assert.equal(agoLabel(-5, t), 'justNow');
});

test('agoLabel: 1~59분', () => {
  assert.equal(agoLabel(1, t), 'minutes:1');
  assert.equal(agoLabel(59, t), 'minutes:59');
});

test('agoLabel: 60분부터 시간, 내림', () => {
  assert.equal(agoLabel(60, t), 'hours:1');
  assert.equal(agoLabel(119, t), 'hours:1');
  assert.equal(agoLabel(120, t), 'hours:2');
  assert.equal(agoLabel(60 * 24 - 1, t), 'hours:23');
});

test('agoLabel: 24시간부터 일, 내림', () => {
  assert.equal(agoLabel(60 * 24, t), 'days:1');
  assert.equal(agoLabel(60 * 24 * 2 - 1, t), 'days:1');
  assert.equal(agoLabel(60 * 24 * 3, t), 'days:3');
  assert.equal(agoLabel(60 * 24 * 365, t), 'days:365');
});

test('splitCareer: 연도와 소속', () => {
  assert.deepEqual(splitCareer('2022 Gen.G'), { period: '2022', name: 'Gen.G' });
  assert.deepEqual(splitCareer('2021 DRX'), { period: '2021', name: 'DRX' });
  assert.deepEqual(splitCareer('2019 Griffin · 데뷔'), { period: '2019', name: 'Griffin · 데뷔' });
});

test('splitCareer: 한글 소속', () => {
  assert.deepEqual(splitCareer('2024 한화생명e스포츠'), { period: '2024', name: '한화생명e스포츠' });
});

test('splitCareer: 소속에 공백이 있어도 첫 비숫자 토큰부터 이름', () => {
  assert.deepEqual(splitCareer('2021 Team Liquid'), { period: '2021', name: 'Team Liquid' });
});

test('splitCareer: 못 가르면 null', () => {
  assert.equal(splitCareer(''), null);
  assert.equal(splitCareer('T1'), null);
  assert.equal(splitCareer('2025'), null);
  assert.equal(splitCareer('2025T1'), null);
  assert.equal(splitCareer('데뷔 2019'), null);
  assert.equal(splitCareer('2025 '), null);
});
