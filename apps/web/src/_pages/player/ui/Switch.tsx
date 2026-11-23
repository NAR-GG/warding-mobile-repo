'use client';

/** 켜기/끄기 스위치. 스타일은 설정 화면과 같은 `pref-switch` 를 쓴다. */
export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`pref-switch${checked ? ' pref-switch--on' : ''}`}
      onClick={() => onChange(!checked)}
    />
  );
}
