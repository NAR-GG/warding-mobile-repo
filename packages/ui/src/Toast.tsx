'use client';

import { useCallback, type ReactNode } from 'react';

import { useSnackBar } from './SnackBar';

export type SnackOptions = {
  /** 노출 시간(ms). 기본 4000. */
  ms?: number;
  /** `AppColors.narDark600` 배경(앱 공용 새로고침 스낵바). 기본은 Flutter 기본 스낵바 색. */
  dark?: boolean;
};

/**
 * `useSnackBar` 의 짧은 이름 — `show(문구)` 와 `node` 를 돌려준다. 스낵바 구현은 [useSnackBar]
 * 하나뿐이고, 이 훅은 `dark` 옵션을 `background` 로 옮겨 주는 얇은 어댑터다.
 */
export function useSnack(): { show: (message: string, options?: SnackOptions) => void; node: ReactNode } {
  const { snack, show } = useSnackBar();
  const showSnack = useCallback(
    (message: string, options?: SnackOptions) =>
      show(message, {
        ms: options?.ms,
        background: options?.dark === true ? 'var(--color-nar-dark600)' : undefined,
      }),
    [show],
  );
  return { show: showSnack, node: snack };
}
