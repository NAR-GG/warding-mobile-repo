/** CSS `cubic-bezier(x1, y1, x2, y2)` 와 같은 곡선. Flutter `Curves.easeOut`/`easeInOut` 을 JS 스크롤 애니메이션에 쓰려고 푼다. */
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-5) return sampleY(t);
      const d = slopeX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    while (lo < hi) {
      const v = sampleX(t);
      if (Math.abs(v - x) < 1e-5) break;
      if (x > v) lo = t;
      else hi = t;
      t = (hi - lo) / 2 + lo;
    }
    return sampleY(t);
  };
}

/** Flutter `Curves.easeOut` = cubic(0, 0, 0.58, 1). */
export const easeOut = cubicBezier(0, 0, 0.58, 1);
/** Flutter `Curves.easeInOut` = cubic(0.42, 0, 0.58, 1). */
export const easeInOut = cubicBezier(0.42, 0, 0.58, 1);

let running = 0;

/** 문서를 [to] 까지 [ms] 동안 굴린다(Dart `animateTo`). 새 호출이 앞선 것을 대신한다. */
export function animateScrollTo(to: number, ms: number, ease: (t: number) => number) {
  const id = ++running;
  const from = window.scrollY;
  const start = performance.now();
  const step = (now: number) => {
    if (id !== running) return;
    const t = Math.min(1, (now - start) / ms);
    window.scrollTo({ top: from + (to - from) * ease(t), behavior: 'instant' });
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** 사용자가 직접 굴리면 진행 중인 애니메이션을 멈춘다. */
export function cancelScrollAnimation() {
  running++;
}
