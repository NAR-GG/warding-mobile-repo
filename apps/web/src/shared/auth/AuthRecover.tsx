'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';

import {
  claimRecoverAttempt,
  getNativeEnv,
  isInWebView,
  onBroadcast,
  refreshAuth,
  type NativeEnv,
} from '@/shared/bridge';

/** 환경(`env`)이 안 올 때 포기하는 시간. 구앱·브라우저는 안내 문구로 떨어진다. */
const ENV_WAIT_MS = 2_500;
/** 복구 뒤 새로고침했는데도 이 컴포넌트가 남아 있으면(여전히 인증 실패) 안내를 보인다. */
const AFTER_REFRESH_MS = 4_000;

/**
 * "로그인이 필요해요" 안내를 그리되, 앱 안이면 먼저 **인증 복구**를 시도한다.
 *
 * 로그인돼 있는데 이 안내가 뜨는 원인은 둘이다 — 쿠키의 access token 이 만료돼 서버가 401 을
 * 준 경우(`reason="rejected"`), 쿠키가 비어 온 경우(`reason="missing"`). 둘 다 네이티브는 로그인
 * 상태이므로 네이티브에 토큰 갱신·쿠키 재적용을 부탁하고(`refreshAuth`) 서버 렌더를 다시 받는다.
 *
 * - **네이티브도 비로그인이면(`env.signedIn === false`) 시도하지 않는다** — 진짜 게스트다.
 * - **구앱(능력 `refreshAuth` 없음)·브라우저는 기존처럼 안내만 보인다.**
 * - **한 화면에서 한 번만 시도한다**(`recoverGate`). 복구 뒤에도 401 이면 안내가 남는다.
 * - 재발급이 영구 실패하면 네이티브가 이미 로그인 화면으로 보냈다 — 웹은 따로 이동하지 않는다.
 *
 * 복구 중에는 안내를 숨겨(`visibility`) 잘못된 문구가 번쩍이지 않게 한다. 레이아웃은 유지한다.
 */
export function AuthRecover({
  reason,
  children,
}: {
  reason: 'rejected' | 'missing';
  children: ReactNode;
}) {
  const router = useRouter();
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    if (!isInWebView()) return;

    let finished = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let off: (() => void) | undefined;

    const start = (env: NativeEnv) => {
      if (finished) return;
      finished = true;
      if (timer) clearTimeout(timer);
      off?.();

      const supported = env.supports?.includes('refreshAuth') === true;
      if (!env.signedIn || !supported || !claimRecoverAttempt(safeSessionStorage(), window.location.pathname)) {
        setRecovering(false);
        return;
      }

      setRecovering(true);
      refreshAuth(reason === 'rejected')
        .then((result) => {
          if (result === 'ok') {
            router.refresh();
            timer = setTimeout(() => setRecovering(false), AFTER_REFRESH_MS);
          } else {
            setRecovering(false);
          }
        })
        .catch(() => setRecovering(false));
    };

    const env = getNativeEnv();
    if (env) {
      start(env);
    } else {
      setRecovering(true);
      off = onBroadcast('env', (m) => start(m.env));
      timer = setTimeout(() => {
        finished = true;
        off?.();
        setRecovering(false);
      }, ENV_WAIT_MS);
    }

    return () => {
      finished = true;
      if (timer) clearTimeout(timer);
      off?.();
    };
  }, [reason, router]);

  return <div style={recovering ? { visibility: 'hidden' } : undefined}>{children}</div>;
}

function safeSessionStorage(): Storage | undefined {
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
}
