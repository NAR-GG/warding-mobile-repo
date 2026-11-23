'use client';

import { useSpoiler } from './SpoilerScope';

/** 헤더 아래 스포방지 켬/끔 — 네이티브 `NarSpoilerToggle` 자리. */
export function SpoilerToggle() {
  const { enabled, toggle } = useSpoiler();
  return (
    <button type="button" className="sc-spoiler" aria-pressed={enabled} onClick={toggle}>
      {enabled ? '스포방지 ON' : '스포방지 OFF'}
    </button>
  );
}
