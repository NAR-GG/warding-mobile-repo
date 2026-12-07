'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useTransition } from 'react';

import { usePullToRefresh } from './usePullToRefresh';

/**
 * 서버 컴포넌트 화면의 '당겨서 새로고침' — 화면 어딘가에 `<PullToRefresh />` 만 두면 된다.
 *
 * 새로고침은 `router.refresh()` 다(서버가 화면을 다시 그린다). 네이티브 `AppRefreshIndicator` 가
 * 뷰모델 `refresh` 를 부르는 것과 같은 효과다. 상태가 클라이언트에 있는 화면은
 * `usePullToRefresh` 를 직접 쓴다.
 */
export function PullToRefresh({ silent = false }: { silent?: boolean } = {}) {
  const router = useRouter();
  const t = useTranslations('common');
  const [pending, start] = useTransition();
  const done = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!pending && done.current !== null) {
      done.current();
      done.current = null;
    }
  }, [pending]);

  const { node } = usePullToRefresh({
    doneLabel: t('refreshDone'),
    showDone: !silent,
    onRefresh: () =>
      new Promise<void>((resolve) => {
        done.current = resolve;
        start(() => router.refresh());
      }),
  });
  return node;
}
