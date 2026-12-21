import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cylinderTransform } from './cylinder';

const H = 176;
const E = 38;
const centerTop = H / 2 - E / 2;

function parse(t: string | null): number[] {
  assert.notEqual(t, null);
  return t!.replace('matrix3d(', '').replace(')', '').split(',').map(Number);
}

/** 칸 안의 한 점(x, y, 0)이 뷰포트 어디에 찍히는지(원근 나눗셈 포함). */
function project(m: number[], top: number, y: number): number {
  const x = 0;
  const z = 0;
  const yy = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
  const ww = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
  return top + yy / ww;
}

test('가운데 칸은 제자리에 그대로 찍힌다(각도 0)', () => {
  const m = parse(cylinderTransform(centerTop, H, E));
  for (const y of [0, E / 2, E]) assert.ok(Math.abs(project(m, centerTop, y) - (centerTop + y)) < 1e-4);
});

test('위·아래 이웃 칸은 세로로 눌린다(칸 높이보다 작게 찍힌다)', () => {
  for (const dy of [-E, E]) {
    const top = centerTop + dy;
    const m = parse(cylinderTransform(top, H, E));
    const h = project(m, top, E) - project(m, top, 0);
    assert.ok(h > 0 && h < E, `height ${h}`);
  }
});

test('보이는 범위 밖(뒷면)은 그리지 않는다', () => {
  assert.equal(cylinderTransform(centerTop + 6 * E, H, E), null);
  assert.equal(cylinderTransform(centerTop - 6 * E, H, E), null);
});

test('가운데를 기준으로 위아래 대칭', () => {
  const t1 = centerTop - E;
  const t2 = centerTop + E;
  const up = project(parse(cylinderTransform(t1, H, E)), t1, E / 2) - H / 2;
  const down = project(parse(cylinderTransform(t2, H, E)), t2, E / 2) - H / 2;
  assert.ok(Math.abs(up + down) < 1e-3, `${up} vs ${down}`);
});
