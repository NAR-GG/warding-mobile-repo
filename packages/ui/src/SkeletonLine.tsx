import { SkeletonBox } from './SkeletonBox';

/**
 * 글자 한 줄 자리 — 실제 텍스트의 줄 높이(`lh`)만큼 자리를 잡고 박스(`w`×`h`)는 그 안에서
 * 세로 가운데에 둔다. 박스만 그리면 줄 높이가 박스 높이로 줄어 데이터가 들어올 때 레이아웃이 튄다.
 * 모든 수치는 시안 px 이다(`SkeletonBox` 와 같다). `mt` 는 위 여백.
 *
 * 스켈레톤마다 같은 헬퍼(`Line`·`Row`)를 복제해 두던 것을 모은 자리다.
 */
export function SkeletonLine({
  w,
  h,
  lh,
  mt = 0,
}: {
  w: number | 'full';
  h: number;
  lh: number;
  mt?: number;
}) {
  return (
    <div
      style={{
        height: `calc(${lh} * var(--scale))`,
        marginTop: mt === 0 ? undefined : `calc(${mt} * var(--scale))`,
        display: 'flex',
        alignItems: 'center',
      }}
    >
      <SkeletonBox w={w} h={h} />
    </div>
  );
}
