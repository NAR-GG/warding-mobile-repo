'use client';

import { useRef, type ReactNode } from 'react';

export function KeepLastOnFailure({ failed, children }: { failed: boolean; children: ReactNode }) {
  const last = useRef<ReactNode>(children);
  if (!failed) last.current = children;
  return <>{failed ? last.current : children}</>;
}
