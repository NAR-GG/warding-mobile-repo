import type { ShortsVideo } from 'warding-api';

/**
 * 네이티브 쇼츠 피드를 여는 `navigate` 대상 문자열 — `shorts?data=…&start=…&filter=…&size=…&team=…`.
 *
 * **홈의 `_pages/home/lib/shortsRoute.ts` 와 같은 규약의 복제다.** FSD 에서 화면(`_pages`)끼리는 서로
 * import 하지 않으므로 한 곳으로 합칠 수 없었다(`shared` 는 도메인 타입 `ShortsVideo` 를 알면 안 된다).
 * 키 이름은 Dart `parseShortsData` 와 짝이라 **한쪽을 고치면 홈 것과 네이티브도 함께 본다.**
 */
export const SHORTS_FETCH_SIZE = 10;

export function shortsFeedRoute({
  videos,
  start,
  teamCode,
}: {
  videos: readonly ShortsVideo[];
  start: number;
  teamCode: string;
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
    filter: teamCode === '' ? 'all' : 'team',
    size: String(SHORTS_FETCH_SIZE),
    team: teamCode,
  });
  return `shorts?${q}`;
}
