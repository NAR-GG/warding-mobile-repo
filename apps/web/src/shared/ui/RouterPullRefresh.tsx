'use client';

import { useRouter } from 'next/navigation';
import { startTransition, type ReactNode } from 'react';

import { PullToRefresh } from './PullToRefresh';

/** 서버가 그린 화면을 다시 받는 시간을 기다리는 값 — `router.refresh()` 는 완료를 알려 주지 않는다. */
const SETTLE_MS = 800;

/**
 * 서버 컴포넌트가 그린 화면의 당겨서 새로고침 — `router.refresh()` 로 같은 라우트를 다시 받는다.
 * (Dart 의 `AppRefreshIndicator(onRefresh: vm.load)` 와 같은 동작.)
 */
export function RouterPullRefresh({ children }: { children: ReactNode }) {
  const router = useRouter();
  return (
    <PullToRefresh
      onRefresh={() =>
        new Promise<void>((resolve) => {
          startTransition(() => router.refresh());
          setTimeout(resolve, SETTLE_MS);
        })
      }
    >
      {children}
    </PullToRefresh>
  );
}
