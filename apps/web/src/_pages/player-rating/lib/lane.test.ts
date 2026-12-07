import test from 'node:test';
import assert from 'node:assert/strict';

import { laneIconPath } from './lane';

test('탑', () => {
  for (const p of ['탑', 'top', 'TOP', 'Top']) assert.equal(laneIconPath(p), '/icons/lane-top.svg', p);
});

test('정글', () => {
  for (const p of ['정글', 'jungle', 'JUG', 'jng']) assert.equal(laneIconPath(p), '/icons/lane-jug.svg', p);
});

test('미드', () => {
  for (const p of ['미드', 'mid', 'Middle']) assert.equal(laneIconPath(p), '/icons/lane-mid.svg', p);
});

test('원딜·바텀', () => {
  for (const p of ['원딜', '바텀', 'bot', 'BOTTOM', 'adc', 'ad']) assert.equal(laneIconPath(p), '/icons/lane-bot.svg', p);
});

test('서포터', () => {
  for (const p of ['서폿', '서포터', 'sup', 'Support', 'supporter']) assert.equal(laneIconPath(p), '/icons/lane-sup.svg', p);
});

test('앞뒤 공백은 무시한다', () => {
  assert.equal(laneIconPath('  top  '), '/icons/lane-top.svg');
  assert.equal(laneIconPath('\t미드\n'), '/icons/lane-mid.svg');
});

test('모르는 포지션과 빈 문자열은 null', () => {
  for (const p of ['', ' ', 'utility', 'to p', 'tops', '탑라이너']) assert.equal(laneIconPath(p), null, JSON.stringify(p));
});
