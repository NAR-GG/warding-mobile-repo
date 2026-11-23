'use client';

import { requestNavigate } from '@/shared/bridge';

/** 아직 네이티브인 화면으로 가는 행(`navigate`). 대상 이름은 Dart `kNativeRoutes` 와 맞춘다. */
export function NativeRow({ route, title }: { route: string; title: string }) {
  return (
    <button type="button" className="mpg-row" onClick={() => requestNavigate(route)}>
      <span className="mpg-row__main">
        <span className="mpg-row__title">{title}</span>
      </span>
      <span className="mpg-chevron" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/mypage/chevron-right.svg" alt="" width={24} height={24} />
      </span>
    </button>
  );
}
