'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { usePref } from '@/shared/bridge';

type Ctx = {
  /** 스포방지 켜짐. 설정을 받기 전·실패 시에도 true(네이티브 기본값) — 숨기는 쪽이 안전하다. */
  enabled: boolean;
  revealed: ReadonlySet<string>;
  reveal: (matchId: string) => void;
  toggle: () => void;
};

const SpoilerContext = createContext<Ctx>({
  enabled: true,
  revealed: new Set(),
  reveal: () => {},
  toggle: () => {},
});

/**
 * 스포방지 상태(기기 설정 `spoilerPrevention` + 카드별 공개). 카드 목록은 서버
 * 컴포넌트로 두고 점수 칸만 이 컨텍스트를 읽는다. 공개 기록은 네이티브처럼 화면
 * 메모리에만 두고 저장하지 않는다.
 */
export function SpoilerScope({ children }: { children: ReactNode }) {
  const { value, save } = usePref('spoilerPrevention');
  const [override, setOverride] = useState<boolean | null>(null);
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(new Set());

  const enabled = override ?? (value === null ? true : value !== 'false');

  const reveal = useCallback((id: string) => setRevealed((s) => new Set(s).add(id)), []);
  const toggle = useCallback(() => {
    const next = !enabled;
    // 네이티브 `_onSpoilerChanged`: 켜면 공개해 둔 카드를 다시 다 가린다.
    if (next) setRevealed(new Set());
    setOverride(next);
    void save(String(next)).then((ok) => {
      if (!ok) setOverride(null);
    });
  }, [enabled, save]);

  const ctx = useMemo(() => ({ enabled, revealed, reveal, toggle }), [enabled, revealed, reveal, toggle]);
  return <SpoilerContext.Provider value={ctx}>{children}</SpoilerContext.Provider>;
}

export const useSpoiler = () => useContext(SpoilerContext);
