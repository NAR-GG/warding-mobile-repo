'use client';

import { useTranslations } from 'next-intl';
import type { ShortsVideo } from 'warding-api';
import { verticalThumbnailUrl } from 'warding-api';

import { requestNavigate } from '@/shared/bridge';

import { shortsFeedRoute } from '../../lib/feed/shortsRoute';

/**
 * 하이라이트 쇼츠 가로 줄. 카드를 누르면 **네이티브 전체화면 세로 피드**로 간다(홈과 같은 방식 —
 * 새 브리지 메시지 없이 기존 `navigate` 의 `route` 에 목록·시작 위치를 싣는다). 클릭 핸들러가 필요해
 * 이 줄만 클라이언트 경계이고, 영상 목록은 서버가 받아 props 로 넘긴다.
 */
export function HighlightRow({ videos, teamCode }: { videos: ShortsVideo[]; teamCode: string }) {
  const t = useTranslations('player');
  return (
    <ul className="pl-feed__shorts">
      {videos.map((v, i) => (
        <li key={v.videoId}>
          <button
            type="button"
            className="pl-feed__short"
            onClick={() => requestNavigate(shortsFeedRoute({ videos, start: i, teamCode }))}
            aria-label={v.title !== '' ? v.title : t('feedHighlights')}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={verticalThumbnailUrl(v) ?? v.thumbnailUrl}
              alt=""
              loading="lazy"
              onError={(e) => {
                // 일부 영상은 세로 썸네일이 없다(404) — 가로 썸네일로 대체한다(홈 카드와 같다).
                const img = e.currentTarget;
                if (v.thumbnailUrl !== '' && img.src !== v.thumbnailUrl) img.src = v.thumbnailUrl;
              }}
            />
            <p>{v.title}</p>
          </button>
        </li>
      ))}
    </ul>
  );
}
