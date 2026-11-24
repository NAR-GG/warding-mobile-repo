/**
 * `CupertinoPicker` 의 원통 휠 변환 — Flutter `RenderListWheelViewport` +
 * `MatrixUtils.createCylindricalProjectionTransform` 의 복제.
 *
 * 기본값은 `CupertinoPicker` 와 같다(`diameterRatio 1.07`, `perspective 0.003`, `squeeze 1.45`,
 * 확대경·불투명도 없음). 각 칸은 뷰포트 가운데 한 자리에 그려진 뒤 위치(분수 y)에서 나온 각도만큼 원통
 * 둘레로 휘고, 가장자리로 갈수록 눌려 보인다. 웹은 칸을 일렬로(스크롤·스냅) 두므로, 칸마다
 * "자기 자리 → 가운데" 이동을 앞에 붙여 같은 결과가 되게 한다.
 */

const DIAMETER_RATIO = 1.07;
const PERSPECTIVE = 0.003;
const SQUEEZE = 1.45;

type Mat = number[]; // 열 우선(column-major) 4x4 — CSS `matrix3d` 와 같다.

const identity = (): Mat => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function mul(a: Mat, b: Mat): Mat {
  const r: Mat = new Array(16).fill(0);
  for (let c = 0; c < 4; c += 1) {
    for (let row = 0; row < 4; row += 1) {
      let s = 0;
      for (let k = 0; k < 4; k += 1) s += a[k * 4 + row]! * b[c * 4 + k]!;
      r[c * 4 + row] = s;
    }
  }
  return r;
}

const translation = (x: number, y: number, z: number): Mat => {
  const m = identity();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
};

const rotationX = (angle: number): Mat => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const m = identity();
  m[5] = c;
  m[6] = s;
  m[9] = -s;
  m[10] = c;
  return m;
};

/** `createCylindricalProjectionTransform(radius, angle, perspective)` (세로 방향). */
function cylindrical(radius: number, angle: number): Mat {
  const p = identity();
  p[11] = -PERSPECTIVE; // (row 3, col 2)
  p[14] = -radius; // (row 2, col 3)
  p[15] = PERSPECTIVE * radius + 1;
  return mul(p, mul(rotationX(angle), translation(0, 0, radius)));
}

/**
 * 뷰포트 높이 [height], 칸 높이 [extent], 뷰포트 위에서 잰 칸 윗변 [top](px) 에 대한 CSS `transform`.
 * 뒷면(±90° 밖)이면 `null` — 그리지 않는다.
 */
export function cylinderTransform(top: number, height: number, extent: number): string | null {
  const maxRadian = Math.asin(1 / DIAMETER_RATIO);
  const fractionalY = (top + extent / 2) / height;
  const angle = (-(fractionalY - 0.5) * 2 * maxRadian) / SQUEEZE;
  if (Number.isNaN(angle) || angle > Math.PI / 2 || angle < -Math.PI / 2) return null;

  const radius = (height * DIAMETER_RATIO) / 2;
  const centerY = height / 2;
  // 뷰포트 가운데를 원점으로 한 원통 변환.
  const c = mul(translation(0, centerY, 0), mul(cylindrical(radius, angle), translation(0, -centerY, 0)));
  // 칸을 자기 자리에서 가운데로 옮긴 뒤(Flutter 는 모든 칸을 가운데에 그린다) 위 변환을 건다.
  const toCenter = translation(0, -(top - (centerY - extent / 2)), 0);
  const w = mul(c, toCenter);
  // CSS 는 칸의 자기 좌표계(원점 = 칸 윗변)에서 변환하므로 윗변 이동으로 감싼다.
  const local = mul(translation(0, -top, 0), mul(w, translation(0, top, 0)));
  return `matrix3d(${local.map((n) => (Math.abs(n) < 1e-9 ? 0 : +n.toFixed(6))).join(',')})`;
}
