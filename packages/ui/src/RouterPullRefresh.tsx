'use client';

import type { ReactNode } from 'react';

import { PullToRefresh } from './PullToRefresh';

/**
 * 서버 컴포넌트가 그린 화면의 당겨서 새로고침 — `router.refresh()` 로 같은 라우트를 다시 받는다.
 * (Dart 의 `AppRefreshIndicator(onRefresh: vm.load)` 와 같은 동작.) 구현은 [PullToRefresh] 하나다.
 */
export function RouterPullRefresh({ children }: { children: ReactNode }) {
  return (
    <>
      <PullToRefresh />
      {children}
    </>
  );
}
