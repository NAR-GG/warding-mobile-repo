// 원통 휠 변환 — 행렬 곱·부호·범위 컷을 고정값(골든)으로 못박는다. 값은 현재 구현의 출력이며
// Flutter `createCylindricalProjectionTransform` 과 같은 식을 옮긴 것이다(높이 200·칸 40 기준).
import assert from 'node:assert/strict';
import test from 'node:test';

import { cylinderTransform } from './cylinder';

const GOLD: [number, number, number, string][] = [
  [0, 200, 40, 'matrix3d(1,0,0,0,0,0.600969,0.617824,-0.001853,0,-0.853719,0.786316,-0.002359,0,28.732686,-35.220631,1.105662)'],
  [20, 200, 40, 'matrix3d(1,0,0,0,0,0.76288,0.478969,-0.001437,0,-0.689648,0.877832,-0.002633,0,16.630046,-22.65134,1.067954)'],
  [60, 200, 40, 'matrix3d(1,0,0,0,0,0.966285,0.165725,-0.000497,0,-0.284066,0.986172,-0.002959,0,3.119278,-4.794095,1.014382)'],
  [80, 200, 40, 'matrix3d(1,0,0,0,0,1,0,0,0,-0.06,1,-0.003,0,0,0,1)'],
  [100, 200, 40, 'matrix3d(1,0,0,0,0,0.986172,-0.165725,0.000497,0,0.165725,0.986172,-0.002959,0,-1.990867,1.834905,0.994495)'],
  [160, 200, 40, 'matrix3d(1,0,0,0,0,0.675108,-0.617824,0.001853,0,0.759361,0.786316,-0.002359,0,-11.510531,-10.507668,1.031523)'],
];

test('가운데·위·아래 칸의 변환이 고정값과 같다(부호·곱·반지름)', () => {
  for (const [top, h, e, want] of GOLD) assert.equal(cylinderTransform(top, h, e), want, `top=${top}`);
});

test('위쪽 칸과 아래쪽 칸은 회전 방향이 반대다(sin 부호)', () => {
  const nums = (s: string | null) => s!.slice(9, -1).split(',').map(Number);
  assert.ok(nums(cylinderTransform(20, 200, 40))[6]! > 0);
  assert.ok(nums(cylinderTransform(140, 200, 40))[6]! < 0);
});

test('뒷면(±90° 밖)·높이 0(NaN) 이면 null', () => {
  assert.equal(cylinderTransform(-300, 200, 40), null);
  assert.equal(cylinderTransform(1000, 200, 40), null);
  assert.equal(cylinderTransform(0, 0, 40), null);
});

test('아주 작은 값은 -0·지수 표기 없이 0 으로 접는다', () => {
  const s = cylinderTransform(80, 200, 40)!;
  assert.ok(!s.includes('e-'));
  assert.ok(!s.includes('-0,'));
});
