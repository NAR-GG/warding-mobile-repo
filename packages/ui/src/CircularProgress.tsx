/**
 * 둥근 진행 표시 — Flutter `CircularProgressIndicator(strokeWidth: 2, color: narText2)` 의 웹 구현.
 *
 * Material 의 무한 모드처럼 호가 늘었다 줄어들며(1333ms) 계속 돈다. 크기는 호출부가 Dart 값(20·22·24)을
 * 넘긴다. 색은 `--color-nar-text2`. "동작 줄이기"에서는 천천히 돈다.
 */
export function CircularProgress({ size, label }: { size: number; label?: string }) {
  return (
    <span
      className="wd-cpi"
      role="progressbar"
      aria-label={label}
      style={{ width: `calc(${size} * var(--scale))`, height: `calc(${size} * var(--scale))` }}
    >
      <svg viewBox="0 0 48 48" className="wd-cpi__svg" aria-hidden="true">
        <circle className="wd-cpi__arc" cx="24" cy="24" r="22" fill="none" strokeWidth="4" strokeLinecap="round" />
      </svg>
    </span>
  );
}
