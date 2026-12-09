'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

/** Flutter `SnackBar` 기본 표시 시간. */
const SNACK_MS = 4000;

type Snack = { text: string; id: number; background?: string };

/**
 * 네이티브 `ScaffoldMessenger.showSnackBar(SnackBar(content: Text(...)))` 의 웹 구현.
 *
 * 앱 테마가 `SnackBarTheme` 을 따로 두지 않아(`main.dart` 는 `ColorScheme.fromSeed`)
 * Material 3 기본 모양이다 — 화면 아래에 가로로 꽉 차게 붙고(fixed), 어두운
 * `inverseSurface` 배경에 14/20 글자, 표시 4초. 이 값들은 Flutter 기본 테마 수치를
 * 옮긴 것이라 실기기와 나란히 확인하지는 못했다.
 *
 * `show` 로 띄우고 `snack` 을 화면 어딘가에 렌더한다. 새로 띄우면 이전 것을 대체한다
 * (`hideCurrentSnackBar` 와 같다). `ms`·`background` 로 `SnackBar(duration:, backgroundColor:)` 를
 * 따라간다(당겨서 새로고침의 "반영 완료!" 는 1초, `narDark600`).
 */
export function useSnackBar(): {
  snack: ReactNode;
  show: (message: string, options?: { ms?: number; background?: string }) => void;
} {
  const [message, setMessage] = useState<Snack | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const show = useCallback((text: string, options?: { ms?: number; background?: string }) => {
    seq.current += 1;
    setMessage({ text, id: seq.current, background: options?.background });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), options?.ms ?? SNACK_MS);
  }, []);

  const snack =
    message !== null ? (
      <div
        key={message.id}
        className="snackbar"
        role="status"
        aria-live="polite"
        style={message.background ? { background: message.background } : undefined}
      >
        {message.text}
      </div>
    ) : null;

  return { snack, show };
}
