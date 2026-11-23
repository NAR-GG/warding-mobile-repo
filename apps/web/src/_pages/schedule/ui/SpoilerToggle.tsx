'use client';

import { useTranslations } from 'next-intl';

import { useSpoiler } from './SpoilerScope';

/** 헤더 스포방지 — 네이티브 `NarSpoilerToggle`(라벨 + 34×19 스위치, `showState: false`). */
export function SpoilerToggle() {
  const t = useTranslations('schedule');
  const { enabled, toggle } = useSpoiler();
  return (
    <button type="button" className="sc-spoiler" role="switch" aria-checked={enabled} onClick={toggle}>
      <span className="sc-spoiler__label">{t('spoilerLabel')}</span>
      <span className={`sc-switch${enabled ? ' sc-switch--on' : ''}`} aria-hidden>
        <i />
      </span>
    </button>
  );
}
