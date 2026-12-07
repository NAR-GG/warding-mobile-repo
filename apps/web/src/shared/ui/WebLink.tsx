'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';

import type { TrackPayload } from '@/shared/analytics';
import { canAnimatePageTransition, pushWebDepth, runPageTransition, track } from '@/shared/bridge';

/**
 * 웹 내부 이동 링크.
 *
 * **`<a>` 가 아니라 Next `<Link>` 다.** 전체 문서 로드를 하면 브라우저가 새
 * 문서를 받는 동안 **이전 화면을 그대로 두기 때문에** `loading.tsx` 가
 * 뜨지 않는다 — 스켈레톤이 있어도 보이지 않는다. 클라이언트 라우팅이면
 * 즉시 스켈레톤이 뜨고 React 런타임도 다시 받지 않는다.
 *
 * 처음엔 번들을 아끼려 `<a>` 를 썼는데, 웹뷰를 미리 데워 두면서
 * (→ `app/bridge/webview_warmup.dart`) React 가 이미 로드돼 있어 그 이유가
 * 사라졌다.
 *
 * **깊이를 기록한다** — 그래야 상세에서 뒤로가기를 눌렀을 때 네이티브가
 * 아니라 웹 히스토리를 되돌린다. 탭 화면은 네이티브 스택이 비어 있어서
 * 네이티브에 맡기면 아무 일도 안 일어난다.
 */
export function WebLink({
  href,
  className,
  children,
  'aria-label': ariaLabel,
  replace = false,
  trackOnClick,
}: {
  href: string;
  className?: string;
  children: ReactNode;
  /** 아이콘만 있는 링크(알림 벨 등)는 라벨이 있어야 읽힌다. */
  'aria-label'?: string;
  /**
   * 히스토리를 쌓지 않고 현재 항목을 바꾼다. **같은 탭 루트 안에서 보는 대상만 바꿀 때** 쓴다
   * (`/my-player?id=` 선수 칩) — 깊이를 올리지 않으므로 뒤로가기 기준이 바뀌지 않고, 슬라이드
   * 전환도 하지 않는다(화면이 들어오는 것이 아니라 같은 화면의 내용이 바뀐다).
   */
  replace?: boolean;
  trackOnClick?: TrackPayload;
}) {
  const router = useRouter();
  if (replace) {
    return (
      <Link className={className} href={href} replace scroll={false} aria-label={ariaLabel}>
        {children}
      </Link>
    );
  }
  return (
    <Link
      className={className}
      href={href}
      onClick={(e) => {
        if (trackOnClick) track(trackOnClick.event, trackOnClick.props);
        pushWebDepth();
        // 네이티브 push 와 같은 슬라이드 전환(`shared/bridge/pageTransition.ts`). 새 탭·보조키·내부 경로가
        // 아닌 링크·지원하지 않는 웹뷰는 `<Link>` 기본 동작에 맡긴다.
        if (
          e.defaultPrevented ||
          e.button !== 0 ||
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey ||
          !href.startsWith('/') ||
          !canAnimatePageTransition()
        ) {
          return;
        }
        e.preventDefault();
        runPageTransition('forward', () => router.push(href));
      }}
      aria-label={ariaLabel}
    >
      {children}
    </Link>
  );
}
