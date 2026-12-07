'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

import { MY_ACTIVITY_TABS } from '../model/tabs';
import { TAB_DIR_KEY } from './TabSlide';

function markDir(dir: 1 | -1) {
  try {
    sessionStorage.setItem(TAB_DIR_KEY, String(dir));
  } catch {
    /* 저장소를 못 쓰면 슬라이드만 없다 */
  }
}

/**
 * "내 활동" 헤더 + 탭.
 *
 * 탭은 **링크**다. 라우트로 갈랐으니 클릭이 곧 이동이고, 각 탭이 자기
 * 데이터를 서버에서 받아 온다 — 클라이언트 상태로 들고 있을 것이 없다.
 *
 * **현재 탭을 경로에서 읽는다.** props 로 받지 않는 이유는 스켈레톤
 * (`loading.tsx`)이 라우트 params 를 받지 못해서다 — 그쪽에서도 탭이
 * 제대로 보이려면 헤더가 스스로 알아야 한다.
 *
 * 클라이언트 경계인 이유는 `onBack` 과 `usePathname` 둘 다다.
 */
export function MyActivityHeader() {
  const t = useTranslations('myActivity');
  const pathname = usePathname();
  const router = useRouter();

  // 세 탭 좌우 스와이프 — Dart `PageView`. 가로로 충분히 끌면 이웃 탭으로 간다(탭은 라우트라
  // 히스토리를 쌓지 않게 replace). 입력·사진처럼 가로 제스처를 쓰는 곳은 건드리지 않는다.
  useEffect(() => {
    const index = MY_ACTIVITY_TABS.findIndex((tab) => pathname === `/my-activity/${tab}`);
    if (index < 0) return;
    let start: { x: number; y: number } | null = null;
    const down = (e: TouchEvent) => {
      const p = e.touches[0];
      const blocked = e.target instanceof Element ? e.target.closest('input, textarea, select, dialog, [data-no-tab-swipe]') : null;
      start = e.touches.length === 1 && p && !blocked ? { x: p.clientX, y: p.clientY } : null;
    };
    const end = (e: TouchEvent) => {
      const s = start;
      start = null;
      const p = e.changedTouches[0];
      if (!s || !p) return;
      const dx = p.clientX - s.x;
      const dy = p.clientY - s.y;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const next = MY_ACTIVITY_TABS[index + (dx < 0 ? 1 : -1)];
      if (next !== undefined) {
        markDir(dx < 0 ? 1 : -1);
        router.replace(`/my-activity/${next}`);
      }
    };
    document.addEventListener('touchstart', down, { passive: true });
    document.addEventListener('touchend', end, { passive: true });
    return () => {
      document.removeEventListener('touchstart', down);
      document.removeEventListener('touchend', end);
    };
  }, [pathname, router]);

  return (
    <>
      <DetailHeader title={t('title')} onBack={goBack} />

      <nav className="nartabs">
        {MY_ACTIVITY_TABS.map((tab) => {
          const on = pathname === `/my-activity/${tab}`;
          return (
            <Link
              key={tab}
              href={`/my-activity/${tab}`}
              // 탭 이동은 히스토리를 쌓지 않는다(Dart `_goToTab` — 뒤로가기는 한 번에 마이페이지로).
              replace
              className={on ? 'nartab nartab--on' : 'nartab'}
              aria-current={on ? 'page' : undefined}
              // 이웃 탭이면 본문이 밀려 들어오게 방향을 남긴다(Dart `_goToTab`: 인접하지 않으면 점프).
              onClick={() => {
                const from = MY_ACTIVITY_TABS.findIndex((x) => pathname === `/my-activity/${x}`);
                const to = MY_ACTIVITY_TABS.indexOf(tab);
                if (from >= 0 && Math.abs(to - from) === 1) markDir(to > from ? 1 : -1);
              }}
              // 같은 탭을 다시 눌러 되받아오지 않게 막는다.
              {...(on ? { 'aria-disabled': true, tabIndex: -1 } : {})}
            >
              <span className="nartab__in">
                <span className="nartab__label">{t(`tabs.${tab}`)}</span>
                <span className="nartab__bar" aria-hidden />
              </span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
