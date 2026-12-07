'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';

/** 마지막 새로고침이 이 안이면 복귀해도 건너뛴다 — 네이티브 `resumeRefreshInterval`(30초). */
const MIN_INTERVAL_MS = 30_000;

const IDLE_DELAY_MS = 800;

/**
 * 앱이 포그라운드로 돌아오면 홈을 다시 그린다 — 네이티브 `didChangeAppLifecycleState(resumed)` →
 * `refreshOnResume()` 와 같다(솔랭 폴링 재개는 `SoloSection` 이 맡는다). 서버 컴포넌트를
 * 다시 렌더하므로 공지·커뮤니티·오늘 경기·순위표·한줄평·콘텐츠가 한꺼번에 갱신된다.
 */
export function ResumeRefresh() {
  const router = useRouter();
  const last = useRef(Date.now());
  const idleHandle = useRef<number | null>(null);
  useEffect(() => {
    const onVisible = () => {
      if (document.hidden) return;
      if (Date.now() - last.current < MIN_INTERVAL_MS) return;
      last.current = Date.now();
      if (idleHandle.current !== null) return;
      idleHandle.current = window.setTimeout(() => {
        idleHandle.current = null;
        router.refresh();
      }, IDLE_DELAY_MS);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      if (idleHandle.current !== null) window.clearTimeout(idleHandle.current);
    };
  }, [router]);
  return null;
}
