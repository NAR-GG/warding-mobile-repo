import type { ShortsVideo } from 'warding-api';

import { SHORTS_TEAM_FETCH_SIZE } from './rules';

/** 홈이 받은 쇼츠 한 페이지의 크기(Dart `HomeViewModel.shortsFetchSize`) — 피드가 같은 크기로 이어 받는다. */
export const SHORTS_FETCH_SIZE = 10;

/**
 * 네이티브 쇼츠 피드를 여는 `navigate` 대상 문자열 — `shorts?data=…&start=…&filter=…&size=…&team=…`.
 *
 * **새 브리지 메시지가 아니다.** 기존 `navigate` 의 `route` 에 값을 실을 뿐이고, 네이티브가
 * `?` 뒤를 파싱한다(`webview_navigate.dart`). 목록(`data`)은 네이티브 홈이 `initialVideos` 로
 * 넘기던 것과 같고, 키 이름은 Dart `parseShortsData` 와 짝이다(코드 생성이 없다).
 */
export function shortsFeedRoute({
  videos,
  start,
  team,
  teamCode,
}: {
  videos: readonly ShortsVideo[];
  start: number;
  team: boolean;
  teamCode: string | null;
}): string {
  const data = JSON.stringify(
    videos.map((v) => ({
      id: v.videoId,
      yt: v.youtubeVideoId,
      title: v.title,
      url: v.videoUrl,
      thumb: v.thumbnailUrl,
      channel: v.channelName,
      views: v.viewCount,
      team: v.teamCode,
      profile: v.channelProfileUrl,
    })),
  );
  const q = new URLSearchParams({
    data,
    start: String(start),
    filter: team ? 'team' : 'all',
    size: String(team ? SHORTS_TEAM_FETCH_SIZE : SHORTS_FETCH_SIZE),
    team: teamCode ?? '',
  });
  return `shorts?${q}`;
}
