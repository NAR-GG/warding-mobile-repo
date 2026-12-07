import assert from 'node:assert/strict';
import test from 'node:test';

import { positionLabel } from './position';

const t = (key: string) => `T:${key}`;

test('탑·정글은 각자 키', () => {
  assert.equal(positionLabel('TOP', t), 'T:laneTop');
  assert.equal(positionLabel('JUNGLE', t), 'T:laneJungle');
});

test('미드는 MID·MIDDLE 둘 다', () => {
  assert.equal(positionLabel('MID', t), 'T:laneMid');
  assert.equal(positionLabel('MIDDLE', t), 'T:laneMid');
});

test('원딜은 BOTTOM·BOT·ADC 모두', () => {
  for (const r of ['BOTTOM', 'BOT', 'ADC']) assert.equal(positionLabel(r, t), 'T:laneBot');
});

test('서포터는 SUPPORT·UTILITY 모두', () => {
  for (const r of ['SUPPORT', 'UTILITY']) assert.equal(positionLabel(r, t), 'T:laneSupport');
});

test('대소문자를 가리지 않는다', () => {
  assert.equal(positionLabel('top', t), 'T:laneTop');
  assert.equal(positionLabel('Jungle', t), 'T:laneJungle');
  assert.equal(positionLabel('adc', t), 'T:laneBot');
  assert.equal(positionLabel('utility', t), 'T:laneSupport');
});

test('모르는 값·빈 값은 원문 그대로(대소문자 유지)', () => {
  assert.equal(positionLabel('Flex', t), 'Flex');
  assert.equal(positionLabel('', t), '');
  assert.equal(positionLabel(' TOP', t), ' TOP');
});

test('번역 함수에 값 없이 키만 넘긴다', () => {
  const calls: unknown[][] = [];
  positionLabel('MID', (...a) => (calls.push(a), 'x'));
  assert.deepEqual(calls, [['laneMid']]);
});
