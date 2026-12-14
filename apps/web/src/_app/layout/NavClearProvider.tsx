'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef } from 'react';

import { ROUTE_EVENT, hasWebDepth, onBroadcast } from '@/shared/bridge';
import { stripLocalePrefix } from '@/shared/lib';

/** 탭 웹뷰가 처음 여는 루트들(`webview_warmup.dart` `_routeFor`). 여기서는 네이티브 하단 네비가 항상 떠 있다. */
const TAB_ROOTS = ['/', '/home', '/schedule', '/community', '/subscription-feed', '/my-player', '/mypage'];

/** 지금 화면 위에 네이티브 하단 네비가 떠 있는가. 탭 루트이거나, 탭 웹뷰 안에서 `WebLink` 로 들어온 화면이다. */
export function navVisible(pathname: string): boolean {
  return TAB_ROOTS.includes(pathname) || hasWebDepth();
}

/**
 * `<html data-nav>` 를 맞춘다 — CSS `--nav-clear` 가 이 값을 본다.
 *
 * 네이티브가 직접 push 한 화면(`WebViewScreen`, 푸시 알림·딥링크 진입)에는 네비가 없어서 바닥 고정 UI 를
 * 올리면 안 된다. **신호가 있으면 신호가 이긴다:** 앱이 `env.hasBottomNav` 를 보내면(탭 웹뷰 true, push 한
 * 단독 화면 false) 그 값을 쓴다. 구버전 앱은 이 필드가 없어서 추정으로 떨어진다 — 탭 루트가 아닌데 웹 깊이가
 * 0 이면(= 이 웹뷰에서 링크를 타고 온 적이 없다) 단독 화면이다. 깊이는 `WebLink` 가 `sessionStorage` 에
 * 센다(`shared/bridge/client.ts`). 첫 페인트 전에는 `RootLayout` 의 인라인 스크립트가 추정 규칙으로 먼저 정한다.
 */
export function NavClearProvider() {
  const pathname = stripLocalePrefix(usePathname());
  // 앱이 알려 준 값. 아직 모르면 null(구앱 포함) — 추정으로 정한다.
  const fromApp = useRef<boolean | null>(null);

  useLayoutEffect(() => {
    const nav = fromApp.current ?? navVisible(pathname);
    document.documentElement.dataset.nav = nav ? '1' : '0';
    // 화면 전환 애니메이션(`pageTransition.ts`)이 새 화면 커밋을 기다린다.
    window.dispatchEvent(new Event(ROUTE_EVENT));
  }, [pathname]);

  useEffect(
    () =>
      onBroadcast('env', (m) => {
        if (typeof m.env.hasBottomNav !== 'boolean') return;
        fromApp.current = m.env.hasBottomNav;
        document.documentElement.dataset.nav = m.env.hasBottomNav ? '1' : '0';
      }),
    [],
  );

  return null;
}
