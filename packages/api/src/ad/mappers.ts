import { type Json, isObject, str } from '../json';
import type { Ad } from './types';

/** 이미지가 없는 광고는 그릴 수 없다 — 건너뛴다(Dart 는 캐스팅이 터져 목록 전체가 실패했다). */
function toAd(j: Json): Ad | null {
  const placement = str(j.placement);
  const imageUrl = str(j.imageUrl);
  if (placement === null || imageUrl === null || imageUrl === '') return null;
  const link = str(j.linkUrl);
  return { placement, imageUrl, linkUrl: link !== null && link !== '' ? link : null };
}

/** `GET /api/ads` — 응답이 배열이다. */
export function toAds(json: unknown): Ad[] {
  if (!Array.isArray(json)) throw new TypeError('ads: 배열이 아니다');
  return json.flatMap((e) => (isObject(e) ? (toAd(e) ?? []) : []));
}

/** 자리에 걸린 광고. 없으면 null — 호출부가 모집 배너를 그린다. */
export const adFor = (ads: readonly Ad[], placement: string): Ad | null =>
  ads.find((a) => a.placement === placement) ?? null;
