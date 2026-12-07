import test, { afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { animateScrollTo, cancelScrollAnimation, easeInOut, easeOut } from './scroll';

const g = globalThis as unknown as Record<string, unknown>;

let frames: Array<(now: number) => void>;
let scrolls: number[];
let nowValue: number;
let scrollY: number;
const saved: Record<string, unknown> = {};

beforeEach(() => {
  frames = [];
  scrolls = [];
  nowValue = 0;
  scrollY = 100;
  for (const k of ['window', 'requestAnimationFrame']) saved[k] = g[k];
  saved.perfNow = performance.now;
  performance.now = () => nowValue;
  g.window = {
    get scrollY() {
      return scrollY;
    },
    scrollTo: (o: { top: number; behavior: string }) => {
      assert.equal(o.behavior, 'instant');
      scrolls.push(o.top);
    },
  };
  g.requestAnimationFrame = (cb: (now: number) => void) => {
    frames.push(cb);
    return frames.length;
  };
});

afterEach(() => {
  cancelScrollAnimation();
  g.window = saved.window;
  g.requestAnimationFrame = saved.requestAnimationFrame;
  performance.now = saved.perfNow as typeof performance.now;
});

const flush = (now: number) => {
  const cbs = frames;
  frames = [];
  for (const cb of cbs) cb(now);
};

test('두 곡선은 0 에서 0, 1 에서 1, 범위 밖은 클램프', () => {
  for (const f of [easeOut, easeInOut]) {
    assert.equal(f(0), 0);
    assert.equal(f(1), 1);
    assert.equal(f(-5), 0);
    assert.equal(f(7), 1);
  }
});

test('easeInOut 은 중간점에서 0.5 이고 앞은 느리고 뒤는 빠르다', () => {
  assert.ok(Math.abs(easeInOut(0.5) - 0.5) < 1e-3);
  assert.ok(easeInOut(0.1) < 0.1);
  assert.ok(easeInOut(0.9) > 0.9);
});

test('easeOut 은 앞이 빠르다(선형보다 위)', () => {
  assert.ok(easeOut(0.1) > 0.1);
  assert.ok(easeOut(0.5) > 0.5);
});

test('두 곡선 모두 단조 증가한다', () => {
  for (const f of [easeOut, easeInOut]) {
    let prev = -1;
    for (let i = 0; i <= 100; i++) {
      const v = f(i / 100);
      assert.ok(v >= prev - 1e-9, `${i}`);
      prev = v;
    }
  }
});

test('애니메이션은 시간 비율에 맞춰 굴리고 끝에서 정확히 목표에 닿는다', () => {
  animateScrollTo(300, 200, (t) => t);
  assert.equal(frames.length, 1);
  flush(100);
  assert.deepEqual(scrolls, [200]);
  assert.equal(frames.length, 1);
  flush(200);
  assert.deepEqual(scrolls, [200, 300]);
  assert.equal(frames.length, 0);
});

test('시간이 지나쳐도 목표를 넘지 않는다', () => {
  animateScrollTo(0, 100, (t) => t);
  flush(5000);
  assert.deepEqual(scrolls, [0]);
  assert.equal(frames.length, 0);
});

test('새 호출이 앞선 애니메이션을 대신한다', () => {
  animateScrollTo(500, 100, (t) => t);
  const first = frames.shift()!;
  animateScrollTo(900, 100, (t) => t);
  first(50);
  assert.deepEqual(scrolls, []);
  flush(100);
  assert.deepEqual(scrolls, [900]);
});

test('cancelScrollAnimation 이후에는 더 굴리지 않는다', () => {
  animateScrollTo(500, 100, (t) => t);
  cancelScrollAnimation();
  flush(50);
  assert.deepEqual(scrolls, []);
  assert.equal(frames.length, 0);
});

test('위로 올라가는 방향도 보간한다', () => {
  scrollY = 400;
  animateScrollTo(0, 100, (t) => t);
  flush(25);
  assert.deepEqual(scrolls, [300]);
});
