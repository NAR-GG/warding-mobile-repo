'use client';

import { useTranslations } from 'next-intl';
import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

/**
 * 선수 페이지 헤더 — 제목은 뒤로가기 옆(Dart `centerTitle: false`).
 *
 * 구독 벨은 `onBell` 이 있을 때만 버튼이다(누르면 구독 시트). 없으면(404·오류
 * 화면) 벨 자체를 그리지 않는다.
 */
export function PlayerHeader({
  title,
  subscribed,
  onBell,
  onBack = goBack,
}: {
  title: string;
  subscribed?: boolean;
  onBell?: () => void;
  /** 기본은 바로 뒤로가기. 쌓인 응원을 먼저 보내야 하는 화면이 바꾼다. */
  onBack?: () => void;
}) {
  const t = useTranslations('player');
  return (
    <DetailHeader
      title={title}
      align="start"
      onBack={onBack}
      trailing={
        subscribed === undefined ? undefined : (
          <button
            type="button"
            className={`pl-bell${subscribed ? ' pl-bell--on' : ''}`}
            aria-label={subscribed ? t('unsubscribeAria', { name: title }) : t('subscribeAria', { name: title })}
            onClick={onBell}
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
          </button>
        )
      }
    />
  );
}
