/**
 * 응원 불꽃 — Dart `Icons.local_fire_department_rounded` 를 대신하는 인라인 SVG.
 * 색은 `currentColor`, 크기는 부르는 쪽 CSS 가 정한다.
 */
export function FlameIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M12 2c.5 3-1.5 4.5-3 6.5C7.5 10.2 6 12 6 14.5 6 18 8.7 21 12 21s6-3 6-6.5c0-2.2-1.2-3.7-2-4.8-.4 1.3-1.2 2-2.2 2.3C14.3 8.5 13.8 4.6 12 2z"
      />
    </svg>
  );
}
