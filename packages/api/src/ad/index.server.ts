import { API_BASE_URL, getJson, type RequestOptions, type Result } from '../client';
import { toAds } from './mappers';
import type { Ad } from './types';

/**
 * 노출 중인 광고. `GET /api/ads` — 인증이 필요 없다(실측 2026-11-24, HTTP 200).
 *
 * **실측 응답이 빈 배열이었다**(그날 집행 중인 광고가 없었다). 필드 모양은 Dart
 * `Ad.fromJson`(`placement`·`imageUrl`·`linkUrl`)을 따랐고 fixture 도 그 모양으로
 * 만든 것이다. 광고가 걸리면 한 번 더 실측해서 맞춘다.
 */
export function fetchAds(options: RequestOptions = {}): Promise<Result<Ad[]>> {
  return getJson(`${API_BASE_URL}/ads`, toAds, options);
}
