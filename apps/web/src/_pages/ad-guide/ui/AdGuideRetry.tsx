'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

/**
 * 광고 안내를 못 받았을 때 — Dart `AdGuideScreen`: 화면 가운데에 문구 + 글자만 있는 '다시 시도'
 * (14/w600, narTextTertiary, 패딩 8). 알약 버튼이 아니다.
 */
export function AdGuideRetry({ message, retry }: { message: string; retry: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <main className="ag-fail">
      <p className="ag-fail__msg">{message}</p>
      <button type="button" className="ag-fail__retry" disabled={pending} onClick={() => start(() => router.refresh())}>
        {retry}
      </button>
    </main>
  );
}
