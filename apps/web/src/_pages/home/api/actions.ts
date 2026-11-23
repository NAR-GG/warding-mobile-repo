'use server';

import { readAuthToken } from '@/shared/auth/index.server';

import { loadSolo, type HomeSolo } from './load';

/**
 * 홈 솔랭 카드 다시 받기 — 5초 폴링과 화면 복귀가 부른다(Dart `HomeViewModel` 의 솔랭 폴링).
 * 실패는 null 이고 화면은 이전 값을 그대로 둔다(Dart 도 마지막 값을 유지한다).
 *
 * 로그인 상태에서는 캐시하지 않는다 — `loadSolo` 가 토큰이 있으면 `no-store` 로 받는다.
 */
export async function refreshSoloAction(withSubs: boolean): Promise<HomeSolo | null> {
  try {
    return await loadSolo(await readAuthToken(), new Date(), withSubs === true);
  } catch {
    return null;
  }
}
