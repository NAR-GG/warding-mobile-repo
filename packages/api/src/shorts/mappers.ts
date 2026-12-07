import { type Json, boolOr, isObject, list, numOr, strOr } from '../json';
import type { ShortsPage, ShortsVideo } from './types';

export const toShortsVideo = (j: Json): ShortsVideo => ({
  videoId: numOr(j.videoId, 0),
  youtubeVideoId: strOr(j.youtubeVideoId, ''),
  title: strOr(j.title, ''),
  videoUrl: strOr(j.videoUrl, ''),
  thumbnailUrl: strOr(j.thumbnailUrl, ''),
  viewCount: numOr(j.viewCount, 0),
  teamCode: strOr(j.teamCode, ''),
  channelName: strOr(j.channelName, ''),
  channelProfileUrl: strOr(j.channelProfileUrl, ''),
});

/** Spring `Page` — 목록이 `content` 래퍼 안에 있다. */
export function toShortsPage(json: unknown): ShortsPage {
  if (!isObject(json)) throw new TypeError('shorts: 객체가 아니다');
  return {
    videos: list(json.content, toShortsVideo),
    // 모르면 마지막으로 본다 — 더 불러오지 않는 쪽이 안전하다.
    last: boolOr(json.last, true),
  };
}
