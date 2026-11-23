'use client';

import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

/**
 * 선수 페이지 헤더 — 제목은 뒤로가기 옆(Dart `centerTitle: false`).
 *
 * **구독 벨은 지금 상태 표시일 뿐이다.** 눌러서 구독하는 시트는 아직 웹에 없어
 * 버튼이 아니라 아이콘으로 둔다(눌러도 아무 일도 없는 버튼을 두지 않는다).
 */
export function PlayerHeader({
  title,
  subscribed,
}: {
  title: string;
  subscribed?: boolean;
}) {
  return (
    <DetailHeader
      title={title}
      align="start"
      onBack={goBack}
      trailing={
        subscribed === undefined ? undefined : (
          <span
            className={`pl-bell${subscribed ? ' pl-bell--on' : ''}`}
            role="img"
            aria-label={subscribed ? `${title} 구독 중` : `${title} 구독 안 함`}
          >
            <svg viewBox="0 0 24 24" fill={subscribed ? 'currentColor' : 'none'} aria-hidden="true">
              <path
                d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        )
      }
    />
  );
}
