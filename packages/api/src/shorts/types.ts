/** 쇼츠 한 건. Flutter `StoryVideo`(`features/shorts/domain`)의 홈이 쓰는 부분. */
export type ShortsVideo = {
  videoId: number;
  youtubeVideoId: string;
  title: string;
  /** 유튜브 주소. 비면 `youtubeVideoId` 로 만든다 → [shortsUrl]. */
  videoUrl: string;
  thumbnailUrl: string;
  viewCount: number;
  /** 채널의 팀 코드. LCK 공식 채널 등은 빈 문자열. */
  teamCode: string;
  /** 채널 이름·프로필 — 네이티브 쇼츠 피드에 그대로 넘긴다. */
  channelName: string;
  channelProfileUrl: string;
};

export type ShortsPage = { videos: ShortsVideo[]; last: boolean };

/** 눌렀을 때 여는 주소. 둘 다 없으면 null(누를 수 없다). */
export function shortsUrl(v: ShortsVideo): string | null {
  if (v.videoUrl !== '') return v.videoUrl;
  if (v.youtubeVideoId !== '') return `https://www.youtube.com/shorts/${v.youtubeVideoId}`;
  return null;
}

/**
 * 세로(9:16) 썸네일. 일부 영상엔 없어(404) 카드가 `thumbnailUrl` 로 폴백한다.
 * Dart `HomeShortsVideo.verticalThumbnailUrl` 과 같다.
 */
export function verticalThumbnailUrl(v: ShortsVideo): string | null {
  return v.youtubeVideoId === '' ? null : `https://i.ytimg.com/vi/${v.youtubeVideoId}/oardefault.jpg`;
}
