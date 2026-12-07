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
/**
 * 직전에 읽거나 쓴 값. 달 이동처럼 `key` 로 화면이 다시 마운트될 때 `null`(로딩)부터 시작하면
 * 기본값이 잠깐 그려졌다 바뀌므로(스포방지가 꺼져 있어도 켜졌다 꺼진다), 마운트 직후엔 이 값으로
 * 시작하고 브리지가 돌려준 값으로 곧바로 바로잡는다.
 */
const lastKnown = new Map<string, string>();

export function usePref(key: string): {
  value: string | null;
  error: boolean;
  save: (next: string) => Promise<boolean>;
} {
  const [value, setValue] = useState<string | null>(() => lastKnown.get(key) ?? null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    getPref(key).then(
      (v) => {
        lastKnown.set(key, v);
        if (alive) setValue(v);
      },
      () => alive && setError(true),
    );
    return () => {
      alive = false;
    };
  }, [key]);

  const save = useCallback(
    (next: string) =>
      setPref(key, next).then(
        () => {
          lastKnown.set(key, next);
          return true;
        },
        () => false,
      ),
    [key],
  );

  return { value, error, save };
}
