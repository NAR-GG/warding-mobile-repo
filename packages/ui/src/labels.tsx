'use client';

import { createContext, useContext, type ReactNode } from 'react';

/**
 * 공용 컴포넌트가 직접 그리는 문구. `packages/ui` 는 i18n 라이브러리에 의존하지 않는다 —
 * 앱이 루트에서 번역한 값을 [UiLabelsProvider] 로 내려 준다. 공급자가 없으면 한국어다.
 *
 * 클라이언트 컴포넌트(`ConfirmDialog`)만 이 값을 읽는다. 서버 컴포넌트인
 * `DetailHeader` 는 context 를 못 읽으므로 `backLabel` props 로 받는다.
 */
export type ReportSheetLabels = {
  title: string;
  abuse: string;
  obscene: string;
  ad: string;
  fraud: string;
  spam: string;
  etc: string;
  etcHint: string;
  submit: string;
};

export type UiLabels = {
  cancel: string;
  confirm: string;
  refreshDone: string;
  reportSheet: ReportSheetLabels;
};

const KO: UiLabels = {
  cancel: '취소',
  confirm: '확인',
  refreshDone: '반영 완료!',
  reportSheet: {
    title: '신고 사유',
    abuse: '욕설·비방',
    obscene: '음란물 유포',
    ad: '상업적 광고 및 판매',
    fraud: '유출·사칭·사기',
    spam: '도배',
    etc: '기타',
    etcHint: '어떤 점이 문제인지 알려주세요',
    submit: '신고하기',
  },
};

const UiLabelsContext = createContext<UiLabels>(KO);

export function UiLabelsProvider({ labels, children }: { labels: UiLabels; children: ReactNode }) {
  return <UiLabelsContext.Provider value={labels}>{children}</UiLabelsContext.Provider>;
}

export function useUiLabels(): UiLabels {
  return useContext(UiLabelsContext);
}
