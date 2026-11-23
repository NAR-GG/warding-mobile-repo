'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

/**
 * 목록을 못 받았을 때·비었을 때의 다시 받기 — 네이티브 `_Retry` 와 같은 알약 버튼.
 * 네이티브는 빈 목록에서도 당겨서 새로고침이 되는데, 웹에는 당겨서 새로고침이 없어 같은
 * 버튼으로 대신한다. 서버 컴포넌트를 다시 렌더한다(`router.refresh`).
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
