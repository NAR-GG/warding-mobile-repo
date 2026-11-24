'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

/** Flutter `SnackBar` 기본 노출 시간(4초). */
const SNACK_MS = 4000;

/**
 * 하단 스낵바 — Flutter `ScaffoldMessenger.showSnackBar(SnackBar(content: Text))` 의 웹 구현.
 *
 * 네이티브 화면은 실패·완료를 인라인 문구가 아니라 하단 스낵바로 알린다. 같은 위치·지속시간
 * (4초)으로 맞추려고 한 곳에 둔다. 새 메시지가 오면 이전 것을 바로 교체한다(Flutter 는 큐에
 * 쌓지만 같은 화면에서 연달아 뜨는 일이 드물다).
 *
 * `node` 를 화면 어딘가에 한 번 그리고, `show(문구)` 를 부른다.
 */
export type SnackOptions = {
  /** 노출 시간(ms). 기본 4000. 당겨서 새로고침의 "반영 완료!" 는 1000(Dart `AppRefreshIndicator`). */
  ms?: number;
  /** `AppColors.narDark600` 배경(앱 공용 새로고침 스낵바). 기본은 Flutter 기본 스낵바 색. */
  dark?: boolean;
};

export function useSnack(): { show: (message: string, options?: SnackOptions) => void; node: ReactNode } {
  const [message, setMessage] = useState<string | null>(null);
  const [dark, setDark] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const show = useCallback((m: string, options: SnackOptions = {}) => {
    setMessage(m);
    setDark(options.dark === true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), options.ms ?? SNACK_MS);
  }, []);

  const node =
    message === null ? null : (
      <div className={dark ? 'wd-snack wd-snack--dark' : 'wd-snack'} role="status" aria-live="polite">
        {message}
      </div>
    );

  return { show, node };
}
