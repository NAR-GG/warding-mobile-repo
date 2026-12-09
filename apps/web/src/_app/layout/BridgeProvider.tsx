'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { HAPTIC_EVENT, type HapticRequest } from 'warding-ui';

import {
  goBack,
  goBackFromSwipe,
  haptic,
  hasWebDepth,
  installBridgeReceiver,
  installSoftRefresh,
  installSwipeBack,
  installTabActive,
  notifyReady,
} from '@/shared/bridge';

/**
 * 브리지 수신기를 설치하고 Stage B 를 앱 전역에서 처리한다.
 *
 * `_app` 레이어에 있는 이유: 어느 화면이든 네이티브 브로드캐스트를 받아야
 * 한다. 화면마다 설치하면 전환 중에 메시지를 놓친다.
 */
export function BridgeProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    const uninstall = installBridgeReceiver();
    const uninstallTabActive = installTabActive();

    // 첫 페인트 완료를 알린다 — 네이티브가 로딩 가림막을 걷는 신호다.
    notifyReady(Date.now());

    const uninstallSoftRefresh = installSoftRefresh(() => router.refresh());
    const uninstallSwipeBack = installSwipeBack({
      // 탭 루트(네비가 떠 있고 웹 깊이 0)에서는 되돌아갈 곳이 없다.
      canBack: () => !(document.documentElement.dataset.nav === '1' && !hasWebDepth()),
      back: ({ animate = true }) => (animate ? goBack() : goBackFromSwipe()),
    });

    // 햅틱: 스위치·체크박스는 전역에서 잡고(화면마다 붙이지 않는다), 나머지는 `packages/ui` 가 이벤트로 요청한다.
    const onToggleClick = (e: MouseEvent) => {
      const el = e.target instanceof Element ? e.target : null;
      if (el?.closest('[role="switch"], input[type="checkbox"], input[type="radio"]')) haptic('selection');
    };
    const onHapticRequest = (e: Event) => haptic((e as CustomEvent<HapticRequest>).detail);
    document.addEventListener('click', onToggleClick, true);
    // iOS WebKit 은 문서에 touchstart 리스너가 하나라도 있어야 `:active`(눌림 피드백, globals.css)를 건다.
    const noop = () => undefined;
    document.addEventListener('touchstart', noop, { passive: true });
    window.addEventListener(HAPTIC_EVENT, onHapticRequest);

    return () => {
      document.removeEventListener('click', onToggleClick, true);
      document.removeEventListener('touchstart', noop);
      window.removeEventListener(HAPTIC_EVENT, onHapticRequest);
      uninstallSwipeBack();
      uninstallSoftRefresh();
      uninstallTabActive();
      uninstall();
    };
  }, [router]);

  return <>{children}</>;
}
