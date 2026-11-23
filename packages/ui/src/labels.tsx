'use client';

import { createContext, useContext, type ReactNode } from 'react';

/**
 * 공용 컴포넌트가 직접 그리는 문구. `packages/ui` 는 i18n 라이브러리에 의존하지 않는다 —
 * 앱이 루트에서 번역한 값을 [UiLabelsProvider] 로 내려 준다. 공급자가 없으면 한국어다.
 *
 * 클라이언트 컴포넌트(`ConfirmDialog`)만 이 값을 읽는다. 서버 컴포넌트인
 * `DetailHeader` 는 context 를 못 읽으므로 `backLabel` props 로 받는다.
 */
export type UiLabels = {
  cancel: string;
  confirm: string;
};

const KO: UiLabels = { cancel: '취소', confirm: '확인' };

const UiLabelsContext = createContext<UiLabels>(KO);

export function UiLabelsProvider({ labels, children }: { labels: UiLabels; children: ReactNode }) {
  return <UiLabelsContext.Provider value={labels}>{children}</UiLabelsContext.Provider>;
}

export function useUiLabels(): UiLabels {
  return useContext(UiLabelsContext);
}
