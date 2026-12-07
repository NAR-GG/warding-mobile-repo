'use client';

import type { ShortsVideo } from 'warding-api';

import { requestNavigate } from '@/shared/bridge';
import { ShortsRail } from '@/widgets/shorts-rail';

import { shortsFeedRoute } from '../../lib/feed/shortsRoute';

/**
 * 하이라이트 쇼츠 가로 줄 — **홈과 같은 공용 카드 줄**(`widgets/shorts-rail`)을 쓴다. 카드를 누르면 네이티브
 * 전체화면 세로 피드로 간다(새 브리지 메시지 없이 기존 `navigate` 의 `route` 에 목록·시작 위치를 싣는다).
 * 클릭 핸들러가 필요해 이 줄만 클라이언트 경계이고, 영상 목록은 서버가 받아 props 로 넘긴다. 줄이 자기 좌우 20
 * 패딩을 가져 `.pl-bleed` 로 본문 거터를 걷는다. 모든 영상이 이 선수 팀 채널이라 팀 배지는 그리지 않는다.
 */
export function HighlightRow({ videos, teamCode }: { videos: ShortsVideo[]; teamCode: string }) {
  return (
    <div className="pl-bleed">
      <ShortsRail
        videos={videos}
        onOpen={(i) => requestNavigate(shortsFeedRoute({ videos, start: i, teamCode }))}
      />
    </div>
  );
}
