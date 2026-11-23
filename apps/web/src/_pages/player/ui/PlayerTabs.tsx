'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { ReactNode } from 'react';

/**
 * 월즈·솔랭 탭. 두 패널을 서버가 모두 그려 넘기고 이쪽은 어느 쪽을 보일지만
 * 고른다 — 탭 전환에 네트워크가 없고, 안 보이는 패널도 이미 SSR 돼 있다.
 * 기본은 월즈다(Dart `PlayerTab.worlds`).
 */
export function PlayerTabs({
  worlds,
  solo,
}: {
  worlds: ReactNode;
  solo: ReactNode;
}) {
  const t = useTranslations('player');
  const [tab, setTab] = useState<'worlds' | 'solo'>('worlds');
  return (
    <>
      <div className="pl-tabs" role="tablist">
        {(['worlds', 'solo'] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            className={`pl-tab${tab === k ? ' pl-tab--on' : ''}`}
            onClick={() => setTab(k)}
          >
            <span className="pl-tab__in">
              <span className="pl-tab__text">{k === 'worlds' ? t('tabWorlds') : t('tabSolo')}</span>
              <span className="pl-tab__line" aria-hidden="true" />
            </span>
          </button>
        ))}
      </div>
      <div role="tabpanel" hidden={tab !== 'worlds'}>
        {worlds}
      </div>
      <div role="tabpanel" hidden={tab !== 'solo'}>
        {solo}
      </div>
    </>
  );
}
