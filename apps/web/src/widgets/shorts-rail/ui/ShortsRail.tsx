'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { shortsUrl, verticalThumbnailUrl, type ShortsVideo } from 'warding-api';

import { isInWebView } from '@/shared/bridge';

function ShortsCard({
  v,
  onOpen,
  badge,
  inApp,
}: {
  v: ShortsVideo;
  onOpen: () => void;
  badge: ReactNode;
  /** 앱 웹뷰 안인가 — 마운트 뒤에야 안다(서버 렌더와 첫 클라이언트 렌더가 같아야 해서). */
  inApp: boolean;
}) {
  const t = useTranslations('home');
  const locale = useLocale();
  const url = shortsUrl(v);
  // 세로 썸네일이 404 면 서버 썸네일로 폴백한다(Dart `_ShortsCard._fallbackThumbnail`).
  const [fallback, setFallback] = useState(false);
  const vertical = verticalThumbnailUrl(v);
  const src = !fallback && vertical !== null ? vertical : v.thumbnailUrl;
  const rejectNonPortrait = (img: HTMLImageElement) => {
    if (src === vertical && img.naturalHeight <= img.naturalWidth) setFallback(true);
  };
  const body = (
    <>
      <span className="hm-shorts__thumb">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={(el) => {
              if (el !== null && el.complete) rejectNonPortrait(el);
            }}
            src={src}
            alt=""
            loading="lazy"
            onLoad={(e) => rejectNonPortrait(e.currentTarget)}
            onError={() => setFallback(true)}
          />
        ) : null}
        <span className="hm-shorts__scrim" />
        <svg className="hm-shorts__play" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8.5 6.4v11.2c0 .8.9 1.3 1.6.8l8.4-5.6c.6-.4.6-1.2 0-1.6L10.1 5.6c-.7-.5-1.6 0-1.6.8z" fill="currentColor" />
        </svg>
        {badge !== null ? <span className="hm-shorts__team">{badge}</span> : null}
        <span className="hm-shorts__views">{t('viewCount', { count: v.viewCount.toLocaleString(locale) })}</span>
      </span>
      <span className="hm-shorts__title">{v.title}</span>
    </>
  );
  // 앱 안이면 전체화면 세로 피드, 브라우저에서는 유튜브 주소(개발·폴백).
  return inApp ? (
    <button type="button" className="hm-shorts__card" onClick={onOpen}>
      {body}
    </button>
  ) : url ? (
    <a className="hm-shorts__card" href={url} target="_blank" rel="noopener noreferrer">
      {body}
    </a>
  ) : (
    <div className="hm-shorts__card">{body}</div>
  );
}

/**
 * 쇼츠 가로 카드 줄 — 홈 콘텐츠 섹션과 선수 페이지 하이라이트가 함께 쓴다.
 *
 * 카드를 누르면 호출부가 정한 `onOpen(index)`(네이티브 전체화면 세로 피드로 `navigate`)를 부른다. 팀 배지는 홈은
 * 로고 사전을 쓰는 `TeamBadge`, 선수 페이지는 그 선수 팀 로고라 호출부가 `badge` 로 그려 넘긴다(`null` 이면 없음).
 * 줄(`hm-shorts`)이 **자기 좌우 20 패딩**을 가진다 — 선수 페이지 본문 안에서는 `.pl-bleed` 로 감싼다.
 */
export function ShortsRail({
  videos,
  onOpen,
  badge = () => null,
}: {
  videos: readonly ShortsVideo[];
  onOpen: (index: number) => void;
  badge?: (video: ShortsVideo) => ReactNode;
}) {
  // 서버는 웹뷰인지 모른다 — 렌더 중에 `isInWebView()` 를 부르면 하이드레이션이 어긋난다(#418). 마운트 뒤에 정한다.
  const [inApp, setInApp] = useState(false);
  useEffect(() => setInApp(isInWebView()), []);
  return (
    <ul className="hm-shorts">
      {videos.map((v, i) => (
        <li key={v.videoId}>
          <ShortsCard v={v} onOpen={() => onOpen(i)} badge={badge(v)} inApp={inApp} />
        </li>
      ))}
    </ul>
  );
}
