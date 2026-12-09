/**
 * 스켈레톤 한 칸. 크기는 시안 기준 px(375 폭) 이고 `--scale` 을 곱해 그린다 —
 * 실제 요소와 같은 치수를 주면 데이터가 들어올 때 레이아웃이 튀지 않는다.
 * 펄스는 공용 `.skeleton` 이다(화면을 오가도 리듬이 어긋나지 않는다).
 */
export function SkeletonBox({
  w,
  h,
  r = 4,
  className = '',
}: {
  /** 시안 px. `'full'` 이면 부모 폭을 다 쓴다. */
  w: number | 'full';
  h: number;
  /** 모서리 반지름(시안 px). 원이면 `h / 2`. */
  r?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`skeleton sk-box ${className}`.trim()}
      style={{
        width: w === 'full' ? '100%' : `calc(${w} * var(--scale))`,
        height: `calc(${h} * var(--scale))`,
        borderRadius: `calc(${r} * var(--scale))`,
      }}
    />
  );
}
