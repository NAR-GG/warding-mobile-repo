'use client';

import { createContext, useContext } from 'react';

import { DEFAULT_UTC_OFFSET_MINUTES, normalizeUtcOffset } from './utcOffset';

const Ctx = createContext<number>(DEFAULT_UTC_OFFSET_MINUTES);

/**
 * 서버(루트 레이아웃)가 쿠키에서 읽은 기기 UTC 오프셋을 클라이언트 컴포넌트에 내려 준다 —
 * SSR 과 하이드레이션이 **같은 값으로 같은 문자열**을 내게 하려는 것이다.
 */
export function UtcOffsetProvider({ minutes, children }: { minutes: number; children: React.ReactNode }) {
  return <Ctx.Provider value={normalizeUtcOffset(minutes)}>{children}</Ctx.Provider>;
}

/** 클라이언트 컴포넌트용. Provider 밖(테스트 등)이면 KST. */
export const useUtcOffset = (): number => useContext(Ctx);
