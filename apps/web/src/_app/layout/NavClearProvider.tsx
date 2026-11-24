'use client';

import { usePathname } from 'next/navigation';
import { useLayoutEffect } from 'react';

import { ROUTE_EVENT, hasWebDepth } from '@/shared/bridge';

/** 탭 웹뷰가 처음 여는 루트들(`webview_warmup.dart` `_routeFor`). 여기서는 네이티브 하단 네비가 항상 떠 있다. */
const TAB_ROOTS = ['/', '/home', '/schedule', '/community', '/subscription-feed', '/mypage'];

/** 지금 화면 위에 네이티브 하단 네비가 떠 있는가. 탭 루트이거나, 탭 웹뷰 안에서 `WebLink` 로 들어온 화면이다. */
export function navVisible(pathname: string): boolean {
  return TAB_ROOTS.includes(pathname) || hasWebDepth();
}

/**
 * `<html data-nav>` 를 맞춘다 — CSS `--nav-clear` 가 이 값을 본다.
 *
 * 네이티브가 직접 push 한 화면(`WebViewScreen`, 푸시 알림·딥링크 진입)에는 네비가 없어서 바닥 고정 UI 를
 * 올리면 안 된다. 새 브리지 메시지 없이 구분한다: 탭 루트가 아닌데 웹 깊이가 0 이면(= 이 웹뷰에서 링크를
 * 타고 온 적이 없다) 단독 화면이다. 깊이는 `WebLink` 가 `sessionStorage` 에 센다(`shared/bridge/client.ts`).
 * 첫 페인트 전에는 `RootLayout` 의 인라인 스크립트가 같은 규칙으로 먼저 정한다.
 */
export function NavClearProvider() {
  const pathname = usePathname();
  useLayoutEffect(() => {
    document.documentElement.dataset.nav = navVisible(pathname) ? '1' : '0';
    // 화면 전환 애니메이션(`pageTransition.ts`)이 새 화면 커밋을 기다린다.
    window.dispatchEvent(new Event(ROUTE_EVENT));
  }, [pathname]);
  return null;
}
