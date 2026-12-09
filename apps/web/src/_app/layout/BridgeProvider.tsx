'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import {
  goBack,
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
    const uninstallSwipeBack = installSwipeBack(() => {
      if (document.documentElement.dataset.nav === '1' && !hasWebDepth()) return false;
      goBack();
      return true;
    });

    return () => {
      uninstallSwipeBack();
      uninstallSoftRefresh();
      uninstallTabActive();
      uninstall();
    };
  }, [router]);

  return <>{children}</>;
}
