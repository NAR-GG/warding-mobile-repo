'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

/**
 * 목록을 못 받았을 때의 다시 받기 — 네이티브 `_Retry` 와 같은 알약 버튼. 서버 컴포넌트를
 * 다시 렌더한다(`router.refresh`). 빈 목록은 버튼이 아니라 당겨서 새로고침(`PullToRefresh`)이다.
 */
export function RetryButton({ label }: { label: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="post-retry"
      disabled={pending}
      onClick={() => start(() => router.refresh())}
    >
      {label}
    </button>
  );
}
