'use client';

import { useCallback, useEffect, useState } from 'react';

import { getPref, setPref } from './client';

/**
 * 기기 설정 하나를 읽고 쓰는 훅.
 *
 * 설정은 네이티브 로컬 저장소에 있어 **SSR 이 못 읽는다** — 마운트 뒤에
 * 브리지로 받는다. 그래서 `value` 는 그때까지 `null` 이고 화면이 로딩을
 * 그린다. 읽기가 실패하면 `error` 를 세우고 화면이 안내한다(기본값으로
 * 그리면 사용자가 저장한 값과 다른 걸 보고 덮어쓰게 된다).
 *
 * `save` 는 성공하면 true. 호출부가 성공 뒤 `goBack()` 한다.
 */
export function usePref(key: string): {
  value: string | null;
  error: boolean;
  save: (next: string) => Promise<boolean>;
} {
  const [value, setValue] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    getPref(key).then(
      (v) => alive && setValue(v),
      () => alive && setError(true),
    );
    return () => {
      alive = false;
    };
  }, [key]);

  const save = useCallback(
    (next: string) => setPref(key, next).then(() => true, () => false),
    [key],
  );

  return { value, error, save };
}
