'use client';

import type { ReactNode } from 'react';

import { requestNavigate } from '@/shared/bridge';

/** `tab-` 뒤에 오는 네이티브 탭 이름 — Dart `AppNavTab` 의 이름과 같다. */
export type NativeTab = 'home' | 'schedule' | 'matchList' | 'community' | 'subscription' | 'mypage';

/**
 * 하단 탭을 **갈아끼우는** 링크. 웹 안 이동(`WebLink`)이 아니라 네이티브가 탭 화면을
 * `pushReplacement` 로 바꾼다 — 하단 네비의 활성 표시와 스택이 네이티브 탭과 같아진다.
 *
 * 새 브리지 메시지가 아니다. 기존 `navigate` 의 `route` 에 `tab-<탭>` 을 실을 뿐이고,
 * 네이티브가 모르는 이름이면(구버전 앱) 아무 일도 일어나지 않는다 — 홈 자체가 새 앱에서만
 * 열리므로 그 경우는 없다.
 */
export function TabLink({
  tab,
  className,
  children,
  label,
}: {
  tab: NativeTab;
  className?: string;
  children: ReactNode;
  label?: string;
}) {
  return (
    <button
      type="button"
      className={`hm-tablink${className ? ` ${className}` : ''}`}
      aria-label={label}
      onClick={() => requestNavigate(`tab-${tab}`)}
    >
      {children}
    </button>
  );
}
