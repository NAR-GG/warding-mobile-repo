import { API_BASE_URL, getJson, putJson, type RequestOptions, type Result } from '../client';
import { toQuietHours } from './mappers';
import type { QuietHours } from './types';

const URL = `${API_BASE_URL}/mobile/me/quiet-hours`;

/** 내 잠자기 설정. **인증 필수.** 호출부가 `cache: 'no-store'` 를 준다. */
export function fetchQuietHours(options: RequestOptions = {}): Promise<Result<QuietHours>> {
  return getJson(URL, toQuietHours, options);
}

/**
 * 저장. **서버가 세 필드를 모두 요구한다**(부분 업데이트 없음). 시작 == 종료거나
 * 분이 5의 배수가 아니면 400 이다.
 */
export function updateQuietHours(
  settings: QuietHours,
  options: RequestOptions = {},
): Promise<Result<QuietHours>> {
  return putJson(URL, toQuietHours, {
    ...options,
    body: { enabled: settings.enabled, startTime: settings.start, endTime: settings.end },
  });
}
